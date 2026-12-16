// The Post tab opens the composer (see the tab bar); this screen is never shown.
import { Redirect } from 'expo-router';
export default function PostTab() { return <Redirect href="/compose" />; }
