import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { baseApi } from '../api/baseApi';
import { tokenStore } from '../shared/auth/tokenStore';

const HUB_URL = `${(import.meta.env.VITE_HUB_BASE_URL as string | undefined) ?? ''}/hubs/messages`;

/**
 * Keeps the Messages page, the menu badges and the notifications fresh without a reload: the server only says "a conversation changed"
 * and the lists ask the API again. If the connection drops it retries on its own; while it is down the pages still refetch when opened.
 */
export function useLiveMessages(enabled: boolean): void {
  const dispatch = useDispatch();
  useEffect(() => {
    if (!enabled) return undefined;
    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, { accessTokenFactory: () => tokenStore.get() ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    const refresh = () => dispatch(baseApi.util.invalidateTags(['Threads', 'NavCounts', 'Notifications']));
    connection.on('ThreadChanged', refresh);
    connection.onreconnected(refresh);
    connection.start().catch(() => undefined);
    return () => {
      connection.off('ThreadChanged', refresh);
      if (connection.state !== HubConnectionState.Disconnected) void connection.stop();
    };
  }, [enabled, dispatch]);
}
