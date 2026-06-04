const scenery = {
  template: `
  <div style="width:85%;margin:0 auto;padding:20px 0;">
    <h1 style="margin:0; text-align:center; padding-bottom:20px; color:#585858;">
      风景图片展示
    </h1>
	
	<!-- 搜索框 -->
	<v-text-field
	  v-model="searchText"
	  label="搜索标题 / 作者"
	  prepend-icon="mdi-magnify"
	  clearable
	  outlined
	  flat
	  dense
	  hide-details
	  class="mb-3 rounded-pill"
	  style="background:#f8f9fa;"
	></v-text-field>

    <!-- 上传按钮 靠右 -->
    <v-btn 
      color="primary" 
      @click="uploadDialog = true"
      class="mb-6 ms-auto"
    >
      分享我的见闻
    </v-btn>

    <!-- ================== 上传弹窗 ================== -->
    <v-dialog
      v-model="uploadDialog"
      max-width="600"
      transition="dialog-transition"
    >
      <v-card>
        <v-card-title class="text-h5" style="color:#393939;padding-bottom:10px">
          分享我的图片
        </v-card-title>

        <v-card-text>
          <v-file-input
            v-model="form.file"
            label="选择图片"
            accept="image/*"
            prepend-icon="mdi-cloud-upload"
            @change="previewImage"
          ></v-file-input>

          <v-img
            v-if="previewUrl"
            :src="previewUrl"
            max-width="100%"
            aspect-ratio="16/9"
            cover
            class="mt-3 mb-3"
          ></v-img>

          <v-text-field 
            v-model="form.title" 
            label="图片标题"
            class="mb-3"
            required
          ></v-text-field>

          <v-textarea 
            v-model="form.intro" 
            label="图片介绍"
            rows="3"
            class="mb-3"
          ></v-textarea>
        </v-card-text>

        <v-card-actions>
          <v-btn @click="uploadDialog = false">取消</v-btn>
          <v-btn color="primary" @click="submitUpload" :loading="loading">确认上传</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ================== 详情弹窗 ================== -->
    <v-dialog
      v-model="detailDialog"
      max-width="600"
      transition="dialog-transition"
    >
      <v-card>
        <v-card-title class="text-h5" style="color:#393939;padding-bottom: 10px">
          {{ detailImage.title || '无标题' }}
        </v-card-title>
        <v-card-text>
          <v-img
            :src="getImageUrl(detailImage.file_path)"
            max-width="100%"
            aspect-ratio="16/9"
            cover
          ></v-img>

          <div class="mt-4">
            <p style="color: #585858;"><strong>图片介绍：</strong>{{ detailImage.intro || '暂无介绍' }}</p>
            <p style="color: #585858;"><strong>上传时间：</strong>{{ formatTime(detailImage.upload_time) }}</p>
            <p style="color: #585858;"><strong>作者：</strong>{{ detailImage.name || '未知' }}</p>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-btn color="primary" @click="detailDialog = false">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ================== 图片卡片列表 ================== -->
    <v-row>
      <v-col v-for="img in filteredImages" :key="img.id" cols="4">
        <v-card 
          class="mx-auto"
          hover
          elevation="3"
          style="
            width: 100%;
            height: 380px;       
            background-color: #f0f7ff;
            transition: all 0.3s ease;
            border-radius: 0;   
            overflow: hidden;
          "
        >
          <v-img
            :src="getImageUrl(img.file_path)"
            style="height: 260px;"
            cover
            @click="openDetail(img)"
            class="cursor-pointer"
          ></v-img>

          <v-card-text style="padding: 12px 16px;">
            <div class="text-subtitle-1 font-weight-medium mb-1" style="color: #1a5276;">
              {{ img.title || '无标题' }}
            </div>
            <div class="text-caption mb-1" style="color: #4a6c8c;">
              上传时间：{{ formatTimeShort(img.upload_time) }}
            </div>
            <div class="text-caption" style="color: #4a6c8c;">
              作者：{{ img.name || '未知' }}
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
  `,
  setup() {
    const uploadDialog = ref(false)
    const detailDialog = ref(false)
    const loading = ref(false)
    const imageList = ref([])
    const previewUrl = ref('')
    const searchText = ref('') // 搜索关键词

//容错判断
    // const userData = localStorage.getItem("userInfo")
    // const parsedData = JSON.parse(userData)
    // const userId = parsedData.student_id
	
	const userData = localStorage.getItem("userInfo");
	let parsedData = null;
	let userId = "";
	
	if (userData) {
	  try {
	    parsedData = JSON.parse(userData);
	    userId = parsedData?.student_id || "";
	  } catch (e) {
	    console.error("解析用户信息失败：", e);
	    userId = "";
	  }
	}
	
	

    const form = ref({
      title: '',
      intro: '',
      file: null
    })

    const detailImage = ref({})

    // ✅ 关键：声明 computed
    const computed = Vue.computed;

    // ✅ 搜索过滤逻辑
    const filteredImages = computed(() => {
      if (!searchText.value) return imageList.value

      const keyword = searchText.value.toLowerCase().trim()
      return imageList.value.filter(item => {
        const title = (item.title || '').toLowerCase()
        const author = (item.name || '').toLowerCase()
        return title.includes(keyword) || author.includes(keyword)
      })
    })

    const previewImage = (files) => {
      if (!files || files.length === 0) {
        previewUrl.value = ''
        return
      }
      const file = files
      previewUrl.value = URL.createObjectURL(file)
    }

    const getImageUrl = (path) => path.replace('./public/', '/public/')

    const openDetail = async (img) => {
      try {
        const res = await fetch(`/api/getImage/${img.id}`)
        const data = await res.json()
        if (data.code === 200) {
          detailImage.value = data.data
          detailDialog.value = true
        } else {
          alert('获取详情失败')
        }
      } catch (e) {
        console.error(e)
        alert('网络错误')
      }
    }

    const formatTime = (t) => {
      if (!t) return ''
      return new Date(t).toLocaleString('zh-CN')
    }

    const formatTimeShort = (t) => {
      if (!t) return ''
      const date = new Date(t)
      return `${date.getMonth() + 1}月${date.getDate()}日`
    }

    const submitUpload = async () => {
      const f = form.value
      if (!f.title) return alert('请输入标题')
      if (!f.file) return alert('请选择图片')

      const size = f.file.size
      const maxSize = 5 * 1024 * 1024
      if (size > maxSize) return alert('图片不能超过5MB')

      const fd = new FormData()
      fd.append('title', f.title)
      fd.append('intro', f.intro)
      fd.append('image', f.file)
      fd.append('user_id', userId)

      loading.value = true
      try {
        const res = await fetch('/api/uploadImage', {
          method: 'POST',
          body: fd
        })
        const data = await res.json()
        if (data.code === 200) {
          alert('上传成功！')
          uploadDialog.value = false
          loadImages()
          form.value = { title: '', intro: '', file: null }
          previewUrl.value = ''
        } else {
          alert('上传失败：' + data.message)
        }
      } catch (err) {
        alert('上传异常')
      } finally {
        loading.value = false
      }
    }

    const loadImages = async () => {
      const res = await fetch('/api/getImages')
      const data = await res.json()
      if (data.code === 200) imageList.value = data.data
    }

    onMounted(() => {
      loadImages()
    })

    return {
      uploadDialog,
      detailDialog,
      form,
      loading,
      imageList,
      previewUrl,
      previewImage,
      getImageUrl,
      submitUpload,
      detailImage,
      openDetail,
      formatTime,
      formatTimeShort,
      searchText,
      filteredImages,
    }
  }
}