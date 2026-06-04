const MyDiary = {
  template: `
    <div class="my-diary-container">
      <!-- 头部 -->
      <v-card class="mb-4">
        <v-card-title class="text-center">
          <v-icon class="mr-2">mdi-book-open</v-icon>
          我的日记
        </v-card-title>
        <v-card-actions class="justify-center">
          <v-btn 
            variant="elevated" 
            color="primary" 
            density="comfortable"
            @click="showAddDialog = true"
          >
            <v-icon class="mr-2">mdi-plus</v-icon>
            写日记
          </v-btn>
        </v-card-actions>
      </v-card>

      <!-- 日记列表 -->
      <v-container fluid>
        <v-row>
          <v-col 
            v-for="(diary, index) in diaries" 
            :key="diary.id" 
            sm="12"
            class="mb-4"
          >
            <v-card 
              class="diary-card" 
              hover
              @click="viewDiary(diary)"
              :color="getCardColor(index)"
              elevation="2"
            >
              <v-card-title class="text-truncate font-weight-bold" :class="getTitleColor(index)">
                {{ diary.title }}
              </v-card-title>
              <v-card-text>
                <p class="text-sm" :class="getContentColor(index)">{{ diary.content }}</p>
              </v-card-text>
              <v-card-subtitle class="text-xs" :class="getSubtitleColor(index)">
                创建于 {{ diary.created_at }}
                <span v-if="diary.updated_at !== diary.created_at" class="ml-2">
                  更新于 {{ diary.updated_at }}
                </span>
              </v-card-subtitle>
              <v-card-actions class="justify-end">
                <v-btn 
                  icon 
                  size="small" 
                  color="orange"
                  @click.stop="editDiary(diary)"
                >
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
                <v-btn 
                  icon 
                  size="small" 
                  color="red"
                  @click.stop="deleteDiary(diary.id)"
                >
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>

        <!-- 空状态 -->
        <v-card v-if="diaries.length === 0 && !loading" class="text-center py-12">
          <v-icon size="64" color="grey-lighten-3">mdi-book-open-variant</v-icon>
          <p class="text-grey mt-4">还没有日记</p>
          <p class="text-grey-lighten-1 text-sm">点击上方按钮写下你的第一篇日记吧</p>
        </v-card>

        <!-- 加载状态 -->
        <v-progress-circular 
          v-if="loading" 
          indeterminate 
          class="mx-auto d-block"
        ></v-progress-circular>
      </v-container>

      <!-- 添加/编辑弹窗 -->
      <v-dialog v-model="showAddDialog" max-width="500px">
        <v-card>
          <v-card-title>{{ editingDiary ? '编辑日记' : '写日记' }}</v-card-title>
          <v-card-text>
            <v-form ref="formRef" v-model="isFormValid" class="space-y-4">
              <v-text-field
                v-model="form.title"
                label="标题 *"
                placeholder="输入日记标题"
                density="comfortable"
                :rules="[v => !!v || '标题不能为空']"
                required
              ></v-text-field>
              <v-textarea
                v-model="form.content"
                label="内容"
                placeholder="写下今天的心情..."
                density="comfortable"
                rows="6"
              ></v-textarea>
            </v-form>
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn 
              variant="outlined" 
              density="comfortable" 
              @click="closeDialog"
            >
              取消
            </v-btn>
            <v-btn
              variant="elevated"
              color="primary"
              density="comfortable"
              @click="saveDiary"
              :loading="saving"
              :disabled="!isFormValid || saving"
              class="ml-2"
            >
              {{ editingDiary ? '保存修改' : '保存' }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- 日记详情弹窗 -->
      <v-dialog v-model="showDetailDialog" max-width="600px">
        <v-card>
          <v-card-title>{{ selectedDiary?.title }}</v-card-title>
          <v-card-text>
            <p class="text-grey-darken-2">{{ selectedDiary?.content }}</p>
            <div class="text-grey text-sm mt-4">
              <p>创建时间：{{ selectedDiary?.created_at }}</p>
              <p v-if="selectedDiary?.updated_at !== selectedDiary?.created_at">
                更新时间：{{ selectedDiary?.updated_at }}
              </p>
            </div>
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn 
              variant="text" 
              density="comfortable" 
              @click="showDetailDialog = false"
            >
              关闭
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- 提示消息 -->
      <v-snackbar
        v-model="snackbar.show"
        :color="snackbar.color"
        :timeout="snackbar.timeout"
        @close="snackbar.show = false"
      >
        {{ snackbar.message }}
        <template v-slot:actions>
          <v-btn icon @click="snackbar.show = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </template>
      </v-snackbar>
    </div>
  `,

  setup() {
    const { ref, reactive, onMounted } = Vue;

    // 状态
    const diaries = ref([]);
    const loading = ref(false);
    const saving = ref(false);
    const isFormValid = ref(false);
    const showAddDialog = ref(false);
    const showDetailDialog = ref(false);
    const selectedDiary = ref(null);
    const editingDiary = ref(null);
    const formRef = ref(null);

    // 表单数据
    const form = reactive({
      title: '',
      content: ''
    });

    // 提示消息
    const snackbar = reactive({
      show: false,
      message: '',
      color: 'success',
      timeout: 3000
    });

    // 获取当前用户ID
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
    const userId = userInfo.student_id;

    // 获取日记列表
    const fetchDiaries = async () => {
      if (!userId) return;
      
      loading.value = true;
      try {
        const res = await fetch('/api/diaries', {
          headers: { 'X-User-Id': userId }
        });
        const data = await res.json();
        if (data.code === 200) {
          diaries.value = data.data;
        }
      } catch (err) {
        console.error('获取日记失败:', err);
        snackbar.message = '获取日记失败';
        snackbar.color = 'error';
        snackbar.show = true;
      } finally {
        loading.value = false;
      }
    };

    // 查看日记详情
    const viewDiary = (diary) => {
      selectedDiary.value = diary;
      showDetailDialog.value = true;
    };

    // 编辑日记
    const editDiary = (diary) => {
      editingDiary.value = diary;
      form.title = diary.title;
      form.content = diary.content;
      showAddDialog.value = true;
    };

    // 删除日记
    const deleteDiary = async (id) => {
      if (!confirm('确定要删除这篇日记吗？')) return;

      try {
        const res = await fetch(`/api/diaries/${id}`, {
          method: 'DELETE',
          headers: { 'X-User-Id': userId }
        });
        const data = await res.json();
        if (data.code === 200) {
          snackbar.message = '删除成功';
          snackbar.color = 'success';
          snackbar.show = true;
          fetchDiaries();
        } else {
          throw new Error(data.message);
        }
      } catch (err) {
        snackbar.message = `删除失败：${err.message}`;
        snackbar.color = 'error';
        snackbar.show = true;
      }
    };

    // 关闭弹窗
    const closeDialog = () => {
      showAddDialog.value = false;
      editingDiary.value = null;
      form.title = '';
      form.content = '';
      formRef.value?.reset();
    };

    // 保存日记
    const saveDiary = async () => {
      const isValid = await formRef.value?.validate();
      if (!isValid) return;

      saving.value = true;

      try {
        if (editingDiary.value) {
          // 更新日记
          const res = await fetch(`/api/diaries/${editingDiary.value.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              title: form.title,
              content: form.content
            })
          });
          const data = await res.json();
          if (data.code !== 200) {
            throw new Error(data.message);
          }
          snackbar.message = '更新成功';
        } else {
          // 添加日记
          const res = await fetch('/api/diaries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              title: form.title,
              content: form.content
            })
          });
          const data = await res.json();
          if (data.code !== 200) {
            throw new Error(data.message);
          }
          snackbar.message = '添加成功';
        }

        snackbar.color = 'success';
        snackbar.show = true;
        closeDialog();
        fetchDiaries();
      } catch (err) {
        snackbar.message = `保存失败：${err.message}`;
        snackbar.color = 'error';
        snackbar.show = true;
      } finally {
        saving.value = false;
      }
    };

    // 获取卡片背景颜色（交替颜色）
    const getCardColor = (index) => {
      const colors = ['blue-lighten-5', 'green-lighten-5', 'purple-lighten-5', 'orange-lighten-5', 'teal-lighten-5'];
      return colors[index % colors.length];
    };

    // 获取标题颜色
    const getTitleColor = (index) => {
      const colors = ['text-blue-darken-3', 'text-green-darken-3', 'text-purple-darken-3', 'text-orange-darken-3', 'text-teal-darken-3'];
      return colors[index % colors.length];
    };

    // 获取内容颜色
    const getContentColor = (index) => {
      const colors = ['text-blue-darken-2', 'text-green-darken-2', 'text-purple-darken-2', 'text-orange-darken-2', 'text-teal-darken-2'];
      return colors[index % colors.length];
    };

    // 获取副标题颜色
    const getSubtitleColor = (index) => {
      const colors = ['text-blue-lighten-2', 'text-green-lighten-2', 'text-purple-lighten-2', 'text-orange-lighten-2', 'text-teal-lighten-2'];
      return colors[index % colors.length];
    };

    // 页面加载时获取日记列表
    onMounted(() => {
      fetchDiaries();
    });

    return {
      diaries,
      loading,
      saving,
      isFormValid,
      showAddDialog,
      showDetailDialog,
      selectedDiary,
      editingDiary,
      formRef,
      form,
      snackbar,
      fetchDiaries,
      viewDiary,
      editDiary,
      deleteDiary,
      closeDialog,
      saveDiary,
      getCardColor,
      getTitleColor,
      getContentColor,
      getSubtitleColor
    };
  }
};
