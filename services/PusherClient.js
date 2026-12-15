import { Pusher } from 'pusher-js';
import apiClient from './apiClient';

// Configuration using the keys from your backend setup [cite: 2026-01-28]
const PusherConfig = {
  AppKey: 'c3cd2956b8cdcf13133a',
  Cluster: 'mt1',
  ForceTLS: true
};

const PusherClient = new Pusher(PusherConfig.AppKey, {
  cluster: PusherConfig.Cluster,
  forceTLS: PusherConfig.ForceTLS,
  // Alerts use private channels: the server must say this signed-in person may listen to this one.
  channelAuthorization: {
    customHandler: ({ socketId, channelName }, callback) => {
      const body = `socket_id=${encodeURIComponent(socketId)}&channel_name=${encodeURIComponent(channelName)}`;
      apiClient
        .post('/pusher/auth', body, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, _silent: true })
        .then((response) => callback(null, response.data))
        .catch((error) => callback(error, null));
    },
  },
});

export default PusherClient;
