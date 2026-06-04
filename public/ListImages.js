const ListImages = {
  template: `
    <!-- 搜索框：outlined+flat 去阴影，圆角、内边距优化 -->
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

    <v-btn append-icon="mdi-image-multiple" color="deep-purple-darken-2" @click="getImages">
      加载图片
    </v-btn>

    <div v-if="images.length === 0" class="mt-3">
      <v-card text="暂无图片数据"></v-card>
    </div>
    <div v-else class="mt-3">
      <v-data-table
        :items="getFilteredImages()"
        :headers="headers"
        item-key="id"
        dense
      >
        <template #item.file_path="{ item }">
          <img
            :src="item.file_path.replace('./public/', '/public/')"
            alt=""
            style="width:60px;height:40px;object-fit:cover;border-radius:4px;"
          />
        </template>
        <template #item.intro="{ item }">
          {{ item.intro && item.intro.length > 30 ? item.intro.slice(0,30)+'…' : item.intro }}
        </template>
        <template #item.upload_time="{ item }">
          {{ formatTime(item.upload_time) }}
        </template>
      </v-data-table>
    </div>
  `,
  setup() {
    const images = ref([]);
    const searchText = ref('');

    const headers = [
      { title: '预览', value: 'file_path' },
      { title: '标题', value: 'title' },
      { title: '介绍', value: 'intro' },
      { title: '上传时间', value: 'upload_time' },
      { title: '作者昵称', value: 'name' }
    ];

    function getFilteredImages() {
      if (!searchText.value) return images.value;
      const keyword = searchText.value.toLowerCase();
      return images.value.filter(item => {
        const title = (item.title || '').toLowerCase();
        const author = (item.name || '').toLowerCase();
        return title.includes(keyword) || author.includes(keyword);
      });
    }

    async function getImages() {
      try {
        const response = await fetch('/api/getImages', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'same-origin'
        });

        if (!response.ok) {
          throw new Error(`HTTP 错误：${response.status}`);
        }

        const result = await response.json();
        console.log(result);

        if (result.code === 200) {
          images.value = result.data;
        } else {
          throw new Error(result.message || '获取图片列表失败');
        }
      } catch (error) {
        console.error('请求失败：', error.message);
        alert('获取图片列表失败：' + error.message);
        images.value = [];
      }
    }

    function formatTime(str) {
      if (!str) return '';
      const d = new Date(str);
      return d.toLocaleString();
    }

    Vue.onMounted(async () => {
      await getImages();
    });

    return {
      getImages,
      images,
      headers,
      formatTime,
      searchText,
      getFilteredImages
    };
  }
};