const Login = {
  template: `
    <v-card density="comfortable" max-width="400px" class="mx-auto my-8">
      <v-card-title class="text-center">学生管理系统登录</v-card-title>
      <v-card-text>
        <!-- 登录表单 -->
        <v-form ref="loginFormRef" v-model="isFormValid" class="space-y-4">
          <!-- 学号输入框 -->
          <v-text-field
            v-model="form.studentId"
            label="学号 *"
            placeholder="例如：S2024001"
            density="comfortable"
            :rules="[
              v => !!v || '学号不能为空',
              v => /^S\\d+$/.test(v) || '学号必须以S开头，后跟数字'
            ]"
            required
            :disabled="loading"
          ></v-text-field>

          <!-- 密码输入框 -->
          <v-text-field
            v-model="form.password"
            label="密码 *"
            placeholder="请输入密码"
            density="comfortable"
            :type="showPassword ? 'text' : 'password'"
            :rules="[
              v => !!v || '密码不能为空',
              v => (v && v.length >= 6) || '密码长度不能少于6位',
              v => (v && v.length <= 20) || '密码长度不能超过20位'
            ]"
            required
            append-icon="mdi-eye"
            @click:append="showPassword = !showPassword"
            :disabled="loading"
            hint="密码长度6-20位"
          ></v-text-field>

          <!-- 记住密码 & 忘记密码 & 注册 -->
          <v-row align="center" class="mt-2">
            <v-col cols="4">
              <v-checkbox
                v-model="rememberPassword"
                label="记住密码"
                density="comfortable"
                :disabled="loading"
              ></v-checkbox>
            </v-col>
            <v-col cols="8" class="d-flex justify-end gap-2">
			<v-btn
			  text
			  color="success"
			  size="small"
			  @click="openRegisterDialog"
			  :disabled="loading"
							 variant="text"
			>
			  注册
			</v-btn>
              <v-btn
                text
                color="primary"
                size="small"
                @click="handleForgotPassword"
                :disabled="loading"
              >
                忘记密码？
              </v-btn>

            </v-col>
          </v-row>
        </v-form>
      </v-card-text>

      <!-- 登录按钮 -->
      <v-card-actions class="justify-center px-4 pb-4">
        <v-btn
          variant="elevated"
          color="primary"
          density="comfortable"
          @click="handleLogin"
          :loading="loading"
          :disabled="!isFormValid || loading"
          width="100%"
        >
          登录
        </v-btn>
      </v-card-actions>

      <!-- 登录提示弹窗 -->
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
    // 表单引用
    const loginFormRef = ref(null);
    // 加载状态
    const loading = ref(false);
    // 表单验证状态
    const isFormValid = ref(false);
    // 密码显示/隐藏
    const showPassword = ref(false);
    // 记住密码
    const rememberPassword = ref(false);
    // 存储键名
    const STORAGE_KEY = 'student_login_info';
    const AUTH_STORAGE_KEY = 'student_auth_info';

    // 表单数据
    const form = reactive({
      studentId: '',
      password: ''
    });

    // 提示条配置
    const snackbar = reactive({
      show: false,
      message: '',
      color: 'success',
      timeout: 3000
    });

    // ====================== ✅ 关键：和后端完全一样的加密函数
    const CryptoJS = window.CryptoJS;
    const encryptPwd = (pwd) => {
      return CryptoJS.MD5(pwd).toString(CryptoJS.enc.Base64);
    };
    // ======================

    // 加载记住的密码
    const loadRememberedPassword = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && stored !== "undefined") {
          const { studentId, password } = JSON.parse(stored);
          form.studentId = studentId;
          form.password = password;
          rememberPassword.value = true;
        }
      } catch (err) {
        console.error('读取记住的密码失败：', err);
        localStorage.removeItem(STORAGE_KEY);
      }
    };

    // 显示提示弹窗
    const showSnackbar = (message, color = 'success') => {
      snackbar.show = true;
      snackbar.message = message;
      snackbar.color = color;
      snackbar.timeout = 3000;
    };

    // 忘记密码处理
    const handleForgotPassword = () => {
      showSnackbar('请联系管理员重置密码', 'info');
    };

    // 处理登录逻辑（只改这里！）
    const handleLogin = async () => {
      const isValid = await loginFormRef.value?.validate();
      if (!isValid) return;

      loading.value = true;

      try {
        // ✅ 关键：登录前先加密密码（和后端一致）
        const encryptedPassword = encryptPwd(form.password);

        const response = await fetch('/api/Login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            studentId: form.studentId,
            password: encryptedPassword, // 传给后端加密后的密码
          })
        });

        if (!response.ok) {
          throw new Error(`服务器错误：${response.status}`);
        }

        const result = await response.json();
        console.log('接口返回完整数据：', result);

        if (result.code !== 200) {
          throw new Error(result.message || '登录失败');
        }

        if (!result.data || !result.data.student) {
          throw new Error('接口返回格式错误');
        }

        const studentData = result.data.student;

        // 登录成功
        localStorage.setItem("userInfo", JSON.stringify(studentData));
        showSnackbar(`登录成功！欢迎 ${studentData.name}`, 'success');

        // 记住密码
        if (rememberPassword.value) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            studentId: form.studentId,
            password: form.password
          }));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }

        // 跳转
        setTimeout(() => {
          if (studentData.isadmin) {
            window.location.href = window.location.origin + window.location.pathname + '#/ListUsers';
          } else {
            window.location.href = window.location.origin + window.location.pathname + '#/';
          }
          location.reload(true);
        }, 1500);

      } catch (error) {
        showSnackbar(`登录失败：${error.message}`, 'error');
        console.error('登录失败：', error);
      } finally {
        loading.value = false;
      }
    };

    // 注册跳转
    const openRegisterDialog = () => {
      window.location.href = window.location.origin + window.location.pathname + '#/AddUser';
    };

    onMounted(() => {
      loadRememberedPassword();
    });

    return {
      loginFormRef,
      loading,
      isFormValid,
      showPassword,
      rememberPassword,
      form,
      snackbar,
      handleLogin,
      handleForgotPassword,
      showSnackbar,
      openRegisterDialog
    };
  }
};