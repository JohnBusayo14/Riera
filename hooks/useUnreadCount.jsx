import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import apiClient from '../services/apiClient';

/** Number of unread notifications, refreshed whenever the screen gains focus. */
export const useUnreadCount = () => {
  const [count, setCount] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    apiClient.get('/notifications', { _silent: true })
      .then(({ data }) => { if (active) setCount(Array.isArray(data) ? data.filter((n) => !(n.isRead ?? n.IsRead)).length : 0); })
      .catch(() => {}); // The badge is a hint; the notifications screen reports its own errors.
    return () => { active = false; };
  }, []));
  return count;
};
