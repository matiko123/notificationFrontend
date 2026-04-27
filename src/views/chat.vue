<template>
  <div class="container mt-4">
    <div class="card shadow">
      
      <div class="card-header bg-primary text-white">
        Side Chat
      </div>

      <div class="card-body" style="height: 350px; overflow-y: auto;">
<div 
  v-for="(msg, i) in messages" 
  :key="i" 
  class="d-flex mb-2"
  :class="msg.client_id === client_id ? 'justify-content-end' : 'justify-content-start'"
>
  <div 
    class="p-2 rounded"
    :class="msg.client_id === client_id ? 'bg-primary text-white' : 'bg-light'"
    style="max-width: 60%;"
  >
    
<small class="d-block opacity-75 mb-1">
  UserID: {{ msg.client_id.substring(0, 8) }}...
</small>

    {{ msg.message }}

  </div>
</div>
      </div>

      <div class="card-footer d-flex">
        <input 
          v-model="message"
          @keyup.enter="sendMessage"
          type="text" 
          class="form-control me-2"
          placeholder="Type message..."
        >
        <button @click="sendMessage" class="btn btn-primary">
          Send
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue"

const messages = ref([])
const message = ref("")
let socket = null

let client_id = localStorage.getItem("client_id")

if (!client_id) {
 client_id = Math.random().toString(36).substring(2) + Date.now()
  localStorage.setItem("client_id", client_id)
}

onMounted(() => {
  socket = new WebSocket("ws://192.168.100.119:8000/ws/notify/")

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data)
    messages.value.push(data)
  }
})

const sendMessage = () => {
  if (!message.value) return

  socket.send(JSON.stringify({
    client_id: client_id,
    message: message.value
  }))

  message.value = ""
}
</script>