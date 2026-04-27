<template>
  <div class="container mt-4">
    <h3>Live Notifications</h3>

    <ul class="list-group">
      <li class="list-group-item" v-for="(msg, i) in messages" :key="i">
        {{ msg.sender }}: {{ msg.message }}
      </li>
    </ul>

    <div v-if="notification" class="alert alert-warning alert-dismissible fade show fixed-bottom w-50">
      <strong>{{ notification.sender }}!</strong><br />
      {{ notification.message }}
      <button type="button" class="btn-close" @click="notification = null"></button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue"

const messages = ref([])
const notification = ref(null)
let socket = null

onMounted(() => {
  socket = new WebSocket("ws://127.0.0.1:8000/ws/notify/")

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data)

    messages.value.unshift(data)

    notification.value = data
  }
})

onBeforeUnmount(() => {
  if (socket) socket.close()
})
</script>