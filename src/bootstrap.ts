// Browser-side bootstrap: writes the session the way jellyfin-apiclient's Credentials class does.
// Kept free of Next/React imports so it can be tested with plain Node (test/bootstrap.test.mjs).

export type Session = {
    serverUrl: string;
    serverId: string;
    serverName?: string;
    /** Missing when only the server is pre-selected (Jellyfin shows its login page for it). */
    accessToken?: string;
    userId?: string;
    /** DeviceId the token was issued to (unknown for tokens passed in via props). */
    deviceId?: string;
};

export function bootstrapScript(session: Session, target: string) {
    const server = {
        Id: session.serverId,
        Name: session.serverName || 'Jellyfin',
        ManualAddress: session.serverUrl,
        LastConnectionMode: 2, // ConnectionMode.Manual
        ...(session.accessToken ? { UserId: session.userId, AccessToken: session.accessToken } : {})
    };
    // `<` escaped so the JSON can never close the <script> tag
    const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
    // Without a server-side token, keep the one the user got by signing in on Jellyfin's login page:
    // otherwise every page load would sign them out.
    return `
var K = 'jellyfin_credentials', server = ${json(server)}, stored = {};
try { stored = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) {}
var others = (stored.Servers || []).filter(function (s) { return s.Id !== server.Id; });
var prev = (stored.Servers || []).filter(function (s) { return s.Id === server.Id; })[0];
if (!server.AccessToken && prev && prev.AccessToken) { server.UserId = prev.UserId; server.AccessToken = prev.AccessToken; }
server.DateLastAccessed = Date.now();
stored.Servers = [server].concat(others);
localStorage.setItem(K, JSON.stringify(stored));
${session.deviceId ? `localStorage.setItem('_deviceId2', ${json(session.deviceId)});` : ''}
location.replace(${json(target)});`;
}
