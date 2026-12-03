#!/usr/bin/env python3
"""Seal a members-only data set for perfectnations.com alone (Live Pages plugin 1.6).

Preeti Sinha, President and CEO, 2 Dec 2026: the data under the Deal Maker Portal is "locked until the
subscription is opened", with a real lock. The full sets are therefore never written to this public repository in
plain form. Each one is sealed:

  1. the data (UTF-8 JSON) is gzipped;
  2. a fresh 256-bit key encrypts it with AES-256-GCM (12-byte nonce, 16-byte tag);
  3. the site's own RSA public key wraps that key with RSA-OAEP (SHA-1, as PHP's OPENSSL_PKCS1_OAEP_PADDING).

The public key lives at data/vault/site-public-key.pem. It is copied from Settings > Perfect Nations Live on the
site, where the private key was made and stays. Only the site can open a seal, and it shows the data only to members
with the right Paid Memberships Pro levels (see the manifest's "members").

A seal is rewritten only when the data changes (field "h", the SHA-256 of the data), so a rebuild with the same
record does not touch the file.

    from vault import seal
    seal('data/vault/pn-pipeline.sealed.json', json_text)
"""
import base64
import gzip
import hashlib
import json
import os
import sys

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_KEY = os.path.join(ROOT, 'data', 'vault', 'site-public-key.pem')


def b64(b):
    return base64.b64encode(b).decode('ascii')


def public_key():
    """The site's public key, or a clear stop: a set is never written in plain form instead."""
    if not os.path.exists(PUBLIC_KEY):
        sys.exit('No data/vault/site-public-key.pem: copy the public key from Settings > Perfect Nations Live first. '
                 'Nothing was written.')
    with open(PUBLIC_KEY, 'rb') as f:
        pem = f.read()
    key = serialization.load_pem_public_key(pem)
    der = key.public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    return key, hashlib.sha256(der).hexdigest()[:16]


def seal(path, text, about=''):
    """Seal text (JSON) into path, relative to the repository. Returns 'sealed' or 'same'."""
    data = text.encode('utf-8')
    json.loads(data)
    h = hashlib.sha256(data).hexdigest()
    key, kid = public_key()
    full = os.path.join(ROOT, path)
    if os.path.exists(full):
        try:
            with open(full, encoding='utf-8') as f:
                old = json.load(f)
            if old.get('h') == h and old.get('kid') == kid:
                return 'same'
        except (ValueError, OSError):
            pass
    aes = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(12)
    sealed = AESGCM(aes).encrypt(nonce, gzip.compress(data, mtime=0), None)
    wrapped = key.encrypt(aes, padding.OAEP(mgf=padding.MGF1(algorithm=hashes.SHA1()), algorithm=hashes.SHA1(), label=None))
    out = {
        'v': 1,
        'about': about or 'Members-only data, sealed for perfectnations.com by tools/vault.py. Do not edit.',
        'alg': 'RSA-OAEP-SHA1 + AES-256-GCM, gzip',
        'kid': kid,
        'h': h,
        'gz': 1,
        'k': b64(wrapped),
        'iv': b64(nonce),
        't': b64(sealed[-16:]),
        'c': b64(sealed[:-16]),
    }
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(json.dumps(out, ensure_ascii=True, indent=1) + '\n')
    return 'sealed'


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: vault.py <out .sealed.json, relative to the repository> <plain .json file>')
    with open(sys.argv[2], encoding='utf-8') as f:
        print(seal(sys.argv[1], f.read()))
