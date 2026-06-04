
const AvatarSetting = {
  template: `
    <div style="max-width:500px;margin:30px auto;padding:20px;">
      <h2 class="text-center mb-4">设置头像</h2>

      <div class="text-center mb-4">
        <v-avatar size="120" color="grey-lighten-2">
          <!-- 优先级：新预览图 > 旧头像 > 默认图标 -->
          <img 
            v-if="previewUrl || currentAvatar" 
            :src="previewUrl || currentAvatar" 
            style="width:100%; height:100%; object-fit:cover; object-position:center;" 
          />
          <v-icon v-else size="80">mdi-account</v-icon>
        </v-avatar>
      </div>

      <v-file-input 
        v-model="file" 
        label="选择头像" 
        accept="image/*"
        prepend-icon="mdi-image"
        @change="preview"
        class="mb-3"
      ></v-file-input>

      <v-btn 
        block 
        color="primary" 
        @click="upload" 
        :loading="loading"
      >
        上传并保存头像
      </v-btn>
	  
	  
	
    </div>

  `,
  setup() {
    const file = ref(null)
    const previewUrl = ref('')
    const loading = ref(false)
    const currentAvatar = ref('') // 旧头像路径
	
	const userData=localStorage.getItem("userInfo")
	console.log('打印用户信息'+userData )
	const parsedData=JSON.parse(userData)
	console.log('解析后的对象',parsedData)
	const userId=parsedData.student_id
	console.log('学生ID',userId)


    // 进入页面加载当前用户头像
    const loadCurrentAvatar = async () => {
      try {
        const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
        const userId = userInfo.student_id
        if (!userId) return

        const res = await fetch(`/api/getUserAvatar/${userId}`)
        const data = await res.json()
        if (data.data) {
          // 处理路径，确保浏览器能访问
          currentAvatar.value = data.data.file_path.replace('./public/', '/public/')
        }
      } catch (err) {
        console.error('加载旧头像失败', err)
      }
    }

    // 选择新图片时，显示预览
    const preview = (f) => {
      if (!f) {
        previewUrl.value = ''
        return
      }
      previewUrl.value = URL.createObjectURL(f)
    }

    // 上传逻辑
    const upload = async () => {
      if (!file.value) return alert('请选择图片')

      const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
      const userId = userInfo.student_id
      if (!userId) return alert('请先登录')

      const fd = new FormData()
      fd.append('avatar', file.value)
      fd.append('user_id', userId)

      loading.value = true
      try {
        const res = await fetch('/api/uploadAvatar', {
          method: 'POST',
          body: fd
        })
        const data = await res.json()
        if (data.code === 200) {
          alert('上传成功！')
          location.reload()
        } else {
          alert(data.message)
        }
      } catch (e) {
        alert('上传失败')
      } finally {
        loading.value = false
      }
    }

    // 页面加载时自动调用
    Vue.onMounted(async () => {
      await loadCurrentAvatar()
    })

    return {
      file,
      previewUrl,
      loading,
      currentAvatar,
      preview,
      upload
    }
  }
}