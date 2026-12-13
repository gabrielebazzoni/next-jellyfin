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
export declare function bootstrapScript(session: Session, target: string): string;
