import { useEffect } from 'react';
import PusherClient from '../services/PusherClient';

export const usePusherNotifications = (UserId, OnNotificationReceived) => {
  useEffect(() => {
    if (!UserId) return;

    // 1. A private channel: the server only signs it for this person (api/pusher/auth)
    const UserChannel = PusherClient.subscribe(`private-user-${UserId}`);

    // 2. Bind to the "ReceiveNotification" event
    const Handler = (Data) => {
      if (__DEV__) console.log('New Notification Received:', Data);
      if (OnNotificationReceived) {
        OnNotificationReceived(Data);
      }
    };
    UserChannel.bind('ReceiveNotification', Handler);

    // 3. Cleanup on unmount. Only this listener is removed: other screens listen to the same channel.
    return () => {
      UserChannel.unbind('ReceiveNotification', Handler);
    };
  }, [UserId, OnNotificationReceived]);
};
