import { createRouter, createWebHistory } from 'vue-router'
import Chat from '@/views/chat.vue'
import Notifications from '@/views/notifications.vue'

const routes = [
  { path: '/', component: Notifications },
  { path: '/chat', component: Chat },
  { path: '/notifications', component: Notifications }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router