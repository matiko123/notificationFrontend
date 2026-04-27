import { ref, onMounted, onBeforeUnmount } from 'vue';

export const useNotifications = () => {
  const messages = ref([]);
  let socket = null;

  const newMessage = ref('');

  const connectWebSocket = () => {
    socket = new WebSocket('wss://realtime.forensicops.online/wss/notify/');

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      newMessage.value = data;
      messages.value.unshift(data);
    };

    socket.onerror = () => {
      setTimeout(connectWebSocket, 3000);
    };

    socket.onclose = () => {
      setTimeout(connectWebSocket, 3000);
    };
  };

  onMounted(() => {
    connectWebSocket();
  });

  onBeforeUnmount(() => {
    if (socket) socket.close();
  });

  return { messages, newMessage };
};