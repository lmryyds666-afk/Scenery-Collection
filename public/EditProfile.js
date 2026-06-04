const EditProfile = {
  template: `
    <v-card density="comfortable" max-width="800px" class="mx-auto my-4">
      <v-card-title>编辑个人信息</v-card-title>
      <v-card-text>
        <v-form ref="formRef" v-model="isFormValid" @submit.prevent="handleSubmit" class="space-y-4">
          <!-- 姓名 -->
          <v-text-field
            v-model="form.name"
            label="姓名 *"
            placeholder="请输入姓名"
            density="comfortable"
            :rules="[
              v => !!v || '姓名不能为空',
              v => (v && v.length <= 20) || '姓名长度不能超过20位'
            ]"
            required
          ></v-text-field>

          <!-- 性别 -->
          <v-select
            v-model="form.gender"
            label="性别 *"
            density="comfortable"
            :items="genderOptions"
            item-value="value"
            item-title="label"
            :rules="[v => !!v || '性别不能为空']"
            required
          ></v-select>

          <!-- 出生日期（下拉日历） -->
          <v-menu
            v-model="dateMenuOpen"
            :close-on-content-click="false"
            :activator="dateActivatorRef"
            transition="scale-transition"
            offset-y
            min-width="290px"
          >
            <v-date-picker
              v-model="form.birth_date"
              @update:model-value="onDateSelect"
              density="comfortable"
            ></v-date-picker>
          </v-menu>

          <v-text-field
            ref="dateActivatorRef"
            v-model="form.birth_date"
            label="出生日期 *"
            density="comfortable"
            readonly
            :rules="[v => !!v || '出生日期不能为空']"
            required
            append-icon="mdi-calendar"
            placeholder="请选择出生日期"
            @click:append="dateMenuOpen = !dateMenuOpen"
          ></v-text-field>

          <!-- 邮箱 -->
          <v-text-field
            v-model="form.email"
            label="邮箱 *"
            placeholder="请输入邮箱地址"
            density="comfortable"
            type="email"
            :rules="[
              v => !!v || '邮箱不能为空',
              v => /^[\\w-]+(\\.[\\w-]+)*@([\\w-]+\\.)+[a-zA-Z]{2,7}$/.test(v) || '邮箱格式不正确'
            ]"
            required
          ></v-text-field>

          <!-- 手机号 -->
          <v-text-field
            v-model="form.phone"
            label="手机号"
            placeholder="请输入11位手机号"
            density="comfortable"
            :rules="[
              v => !v || /^1[3-9]\\d{9}$/.test(v) || '手机号格式不正确（11位数字）'
            ]"
          ></v-text-field>

          <!-- 密码（可选修改） -->
          <v-text-field
            v-model="form.password"
            label="新密码"
            placeholder="不修改则留空"
            density="comfortable"
            type="password"
            :rules="[
              v => !v || (v && v.length >= 6) || '密码长度不能少于6位'
            ]"
          ></v-text-field>

          <v-text-field
            v-model="form.confirmPassword"
            label="确认新密码"
            placeholder="和上面密码一致"
            density="comfortable"
            type="password"
            :rules="[
              v => !v || v === form.password || '两次密码不一致'
            ]"
          ></v-text-field>
        </v-form>
      </v-card-text>

      <v-card-actions class="justify-end px-4 pb-4">
        <v-btn variant="outlined" density="comfortable" @click="handleReset" :disabled="loading">
          重置
        </v-btn>
        <v-btn
          variant="elevated"
          color="primary"
          density="comfortable"
          @click="handleSubmit"
          :loading="loading"
          :disabled="!isFormValid || loading"
          class="ml-2"
        >
          保存修改
        </v-btn>
      </v-card-actions>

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
    </v-card>
  `,

  setup() {
    const formRef = ref(null);
    const loading = ref(false);
    const isFormValid = ref(false);

    const genderOptions = [
      { label: '男', value: 'M' },
      { label: '女', value: 'F' }
    ];

    const form = reactive({
      name: '',
      gender: '',
      birth_date: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: ''
    });

    const snackbar = reactive({
      show: false,
      message: '',
      color: 'success',
      timeout: 3000
    });

    const dateMenuOpen = ref(false);
    const dateActivatorRef = ref(null);

    // 获取当前用户ID
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
    const studentId = userInfo.student_id;

    // 页面加载：读取用户数据并回填表单
    onMounted(async () => {
      if (!studentId) {
        snackbar.message = '未登录，请先登录';
        snackbar.color = 'error';
        snackbar.show = true;
        return;
      }

      try {
        const res = await fetch(`/api/student/${studentId}`);
        const data = await res.json();
        if (data.code === 200) {
          form.name = data.data.name || '';
          form.gender = data.data.gender || '';
          form.birth_date = data.data.birth_date || '';
          form.email = data.data.email || '';
          form.phone = data.data.phone || '';
        }
      } catch (err) {
        console.error('加载用户信息失败', err);
      }
    });

    // 日期选择器回调
    const onDateSelect = (value) => {
      if (value) {
        form.birth_date = new Date(value).toISOString().split('T')[0];
        dateMenuOpen.value = false;
      }
    };

    // 重置表单（恢复原始数据）
    const handleReset = async () => {
      formRef.value?.reset();
      snackbar.show = false;

      // 重新加载用户信息
      if (studentId) {
        const res = await fetch(`/api/student/${studentId}`);
        const data = await res.json();
        if (data.code === 200) {
          form.name = data.data.name || '';
          form.gender = data.data.gender || '';
          form.birth_date = data.data.birth_date || '';
          form.email = data.data.email || '';
          form.phone = data.data.phone || '';
        }
      }
      form.password = '';
      form.confirmPassword = '';
    };

    // 提交修改
    const handleSubmit = async () => {
      const isValid = await formRef.value?.validate();
      if (!isValid) return;

      loading.value = true;

      try {
        const updateData = {
          name: form.name,
          gender: form.gender,
          birth_date: form.birth_date,
          email: form.email,
          phone: form.phone
        };

        // 如果填写了密码，才发送密码字段
        if (form.password) {
          updateData.password = form.password;
        }

        const res = await fetch(`/api/updateStudent/${studentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateData)
        });

        const result = await res.json();
        if (result.code !== 200) {
          throw new Error(result.message || '保存失败');
        }

        snackbar.message = '信息保存成功！';
        snackbar.color = 'success';
        snackbar.show = true;

        // 更新 localStorage 里的用户信息（主要更新 name）
        const updatedUser = JSON.parse(localStorage.getItem('userInfo'));
        updatedUser.name = form.name;
        localStorage.setItem('userInfo', JSON.stringify(updatedUser));

        // 清空密码字段
        form.password = '';
        form.confirmPassword = '';

      } catch (err) {
        snackbar.message = `保存失败：${err.message}`;
        snackbar.color = 'error';
        snackbar.show = true;
      } finally {
        loading.value = false;
      }
    };

    return {
      formRef,
      loading,
      isFormValid,
      genderOptions,
      dateMenuOpen,
      dateActivatorRef,
      form,
      snackbar,
      onDateSelect,
      handleReset,
      handleSubmit
    };
  }
};