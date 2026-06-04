const ListUsers = {
  template: `
    <v-btn append-icon="mdi-account-circle" color="deep-purple-darken-2" @click="getStudents">
      加载数据
    </v-btn>
    <v-btn append-icon="mdi-account-circle" color="deep-purple-darken-2" to="/AddUser">
      添加学生
    </v-btn>
    <div v-if="workers.length === 0">
      <v-card text="努力造假中..."></v-card>
    </div>
    <div v-else>
      <v-data-table :headers="showheaders" :items="workers">
        <template v-slot:item.actions="{ item }">
          <div class="d-flex gap-2 justify-end">
            <v-icon color="medium-emphasis" icon="mdi-pencil" size="small" @click="edit(item.student_id)"></v-icon>
            <v-icon color="medium-emphasis" icon="mdi-delete" size="small" @click="remove(item.student_id)"></v-icon>
          </div>
        </template>
      </v-data-table>
    </div>
  `,
  setup() {
    const workers = Vue.ref([]);
    const isadmin = Vue.ref(false);

    // 从 localStorage 读取用户信息
    const getUserInfo = () => {
      try {
        const stored = localStorage.getItem("userInfo");
        if (stored) {
          return JSON.parse(stored);
        }
      } catch (e) {
        console.error("读取用户信息失败", e);
      }
      return null;
    };

    async function getStudents() {
      // 直接从 localStorage 获取管理员状态
      const userInfo = getUserInfo();
      isadmin.value = userInfo?.isadmin || false;
      const nname = userInfo?.name || 'none';
      console.log(`当前用户：${nname}，是否管理员：`, isadmin.value);

      try {
        const response = await fetch('/api/getStudents', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP 错误：${response.status}`);
        }

        const result = await response.json();
        console.log("接口返回数据：", result);

        if (result.code === 200) {
          workers.value = result.data;
        } else {
          throw new Error(result.message || '获取失败');
        }
      } catch (error) {
        console.error('请求失败：', error.message);
        alert('获取学生列表失败：' + error.message);
        workers.value = [];
      }
    }

    const headers = Vue.ref([
      { title: 'ID', key: 'student_id' },
      { title: '学号', key: 'student_number' },
      { title: '姓名', key: 'name' },
      { title: '性别', key: 'gender' },
      { title: '生日', key: 'birth_date' },
      { title: '邮箱', key: 'email' },
      { title: '电话', key: 'phone' },
      {
        title: '操作',
        key: 'actions',
        sortable: false,
        align: 'center'
      }
    ]);

    const edit = async (id) => {
      if (isadmin.value) {
        alert("是管理员，可以编辑数据！");
      } else {
        alert("不是管理员，不可以编辑数据！");
      }
    };

    const remove = async (id) => {
      if (isadmin.value) {
        alert(`是管理员，可以删除学生${id}！`);
      } else {
        alert(`不是管理员，不可以删除学生${id}！`);
      }
    };

    const showheaders = Vue.computed(() => {
      const userInfo = getUserInfo();
      isadmin.value = userInfo?.isadmin || false;
      if (isadmin.value) {
        return headers.value;
      } else {
        return headers.value.filter(h => h.key !== 'actions');
      }
    });

    Vue.onMounted(async () => {
      await getStudents();
    });

    return {
      edit,
      remove,
      getStudents,
      workers,
      isadmin,
      showheaders,
    };
  }
};