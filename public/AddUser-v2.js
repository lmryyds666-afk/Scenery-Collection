const AddUser = {
	template: `<v-card density="comfortable" max-width="800px" 
    class="mx-auto my-4"
  >
    <v-card-title>添加学生信息</v-card-title>
    <v-card-text>
      <!-- 表单容器 -->
      <v-form ref="formRef" v-model="isFormValid"
				@submit.prevent="handleSubmit"  class="space-y-4"
      >
        <!-- 学号 -->
        <v-text-field  v-model="form.studentId"
          label="学号 *" placeholder="例如：S2024001"
          density="comfortable"
          :rules="[
            v => !!v || '学号不能为空',
            v => (v && v.length >= 5) || '学号长度不能少于5位',
            v => /^S\\d+$/.test(v) || '学号必须以S开头，后跟数字（如S2024001）'
          ]"
          required
        ></v-text-field>

        <!-- 姓名 -->
        <v-text-field v-model="form.name" label="姓名 *"
          placeholder="请输入学生姓名"  density="comfortable"
          :rules="[
            v => !!v || '姓名不能为空',
            v => (v && v.length <= 20) || '姓名长度不能超过20位'
          ]"
          required
        ></v-text-field>

				<!-- 密码 -->
        <v-text-field
          v-model="form.password"
          label="密码 *"
          placeholder="请输入密码"
          density="comfortable"
          :type="showPassword ? 'text' : 'password'"
          :rules="[
            v => !!v || '密码不能为空',
            v => (v && v.length >= 6) || '密码长度不能少于6位'
          ]"
          required
          append-icon="mdi-eye"
          @click:append="showPassword = !showPassword"
        ></v-text-field>

        <!-- 确认密码 -->
        <v-text-field
          v-model="form.confirmPassword"
          label="确认密码 *"
          placeholder="请再次输入密码"
          density="comfortable"
          :type="showConfirmPassword ? 'text' : 'password'"
          :rules="[
            v => !!v || '请确认密码',
            v => v === form.password || '两次输入的密码不一致'
          ]"
          required
          append-icon="mdi-eye"
          @click:append="showConfirmPassword = !showConfirmPassword"
        ></v-text-field>
		
        <!-- 性别 -->
        <v-select
          v-model="form.gender"  label="性别 *"  density="comfortable"
          :items="genderOptions" item-value="value"  item-title="label"
          :rules="[v => !!v || '性别不能为空']"
          required
        ></v-select>
				
				<!-- 日期选择器 -->
        <v-menu
          v-model="dateMenuOpen"
          :close-on-content-click="false"
          :activator="dateActivatorRef"
          transition="scale-transition"
          offset-y
          min-width="290px"
        >
          <v-date-picker
            v-model="form.birthday"
            @update:model-value="onDateSelect" 
            density="comfortable"
          ></v-date-picker>
        </v-menu>

        <v-text-field
          ref="dateActivatorRef"
          v-model="form.birthday"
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
          label="手机号 *"
          placeholder="请输入11位手机号"
          density="comfortable"
          :rules="[
            v => !!v || '手机号不能为空',
            v => /^1[3-9]\\d{9}$/.test(v) || '手机号格式不正确'
          ]"
          required
        ></v-text-field>
      </v-form>
    </v-card-text>

    <!-- 按钮 -->
    <v-card-actions class="justify-end px-4 pb-4">
      <v-btn
        variant="outlined"
        density="comfortable"
        @click="handleReset"
        :disabled="loading"
      >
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
        提交
      </v-btn>
    </v-card-actions>

    <!-- 提示 -->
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
  </v-card>`,

	setup() {	
		const formRef = ref(null);		
		const loading = ref(false);		
		const isFormValid = ref(false);		
		const genderOptions = [
		  { label: '男', value: 'M' },
		  { label: '女', value: 'F' }
		];		
		const showPassword = ref(false);	       
		const showConfirmPassword = ref(false);	
		
		const form = reactive({
		  studentId: '', 
		  name: '', 
		  gender: '',
		  birthday: '', 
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
		
		// ====================== ✅ 关键：统一加密函数（和后端完全一样）
		const CryptoJS = window.CryptoJS;
		const encryptPwd = (pwd) => {
			return CryptoJS.MD5(pwd).toString(CryptoJS.enc.Base64);
		};
		// ======================
		
		const handleReset = () => {		  
		  form.studentId = '';  
		  form.name = '';  
		  form.gender = '';
		  form.birthday = '';  
		  form.email = '';  
		  form.phone = '';
			form.password = '';
			form.confirmPassword = '';
			dateMenuOpen.value = false; 
		  formRef.value?.reset();
		  snackbar.show = false;
		};
		
		const dateMenuOpen = ref(false); 
		const dateActivatorRef = ref(null); 
		const onDateSelect = (value) => {
		  if (value) {
		    form.birthday = new Date(value).toISOString().split('T')[0];
		    dateMenuOpen.value = false; 
		  }
		};

		// 提交表单
		const handleSubmit = async () => {
		  const isValid = await formRef.value?.validate();
		  if (!isValid) return;
		
		  loading.value = true;
		  try {
				// ✅ 加密密码（和后端一致）
				const encryptedPassword = encryptPwd(form.password);

		    const response = await fetch('/api/addStudents', {
		      method: 'POST',
		      headers: { 'Content-Type': 'application/json' },
		      body: JSON.stringify({
		        studentId: form.studentId,
		        name: form.name,
		        gender: form.gender,
		        birthday: form.birthday,
		        email: form.email,
		        phone: form.phone,
						password: encryptedPassword, // 加密后再传
						isadmin: false
		      })
		    });
		
		    if (!response.ok) {
		      throw new Error(`服务器错误：${response.status}`);
		    }
		
		    const result = await response.json();
		
		    if (result.code !== 200) {
		      throw new Error(result.message || '添加失败');
		    }
		    
		    snackbar.message = `注册成功！即将跳转到登录`;
		    snackbar.color = 'success';
		    snackbar.show = true;
		
				// 延迟跳登录
				setTimeout(() => {
					window.location.href = window.location.origin + window.location.pathname + '#/Login';
				}, 1500);
		
		  } catch (error) {
		    snackbar.message = `失败：${error.message}`;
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
			onDateSelect,
			form,
			snackbar,
			handleSubmit,
			handleReset,
			showPassword,        
			showConfirmPassword
		};
	}
};