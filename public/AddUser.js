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

        <!-- 性别 -->
        <v-select
          v-model="form.gender"  label="性别 *"  density="comfortable"
          :items="genderOptions" item-value="value"  item-title="label"
          :rules="[v => !!v || '性别不能为空']"
          required
        ></v-select>
				
				<!-- 下拉弹出式日期选择器（核心修改） -->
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

        <!-- 日期输入框（触发下拉面板） -->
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
            v => /^1[3-9]\\d{9}$/.test(v) || '手机号格式不正确（11位数字）'
          ]"
          required
        ></v-text-field>
      </v-form>
    </v-card-text>

    <!-- 表单操作按钮 -->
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

    <!-- 提交成功提示 -->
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
		// 表单引用
		const formRef = ref(null);		
		// 加载状态
		const loading = ref(false);		
		// 表单验证状态
		const isFormValid = ref(false);		
		// 性别选项
		const genderOptions = [
		  { label: '男', value: 'M' },
		  { label: '女', value: 'F' }
		];		
		// 表单数据
		const form = reactive({
		  studentId: '', name: '', gender: '',
		  birthday: '', email: '', phone: ''
		});		
		// 提示条配置
		const snackbar = reactive({
		  show: false, message: '',
		  color: 'success', timeout: 3000
		});
		
		// 重置表单数据
		const handleReset = () => {		  
		  form.studentId = '';  form.name = '';  form.gender = '';
		  form.birthday = '';  form.email = '';  form.phone = '';
			dateMenuOpen.value = false; // 重置时关闭日期面板
		  // 重置表单验证状态
		  formRef.value?.reset();
		  // 关闭提示条
		  snackbar.show = false;
		};
		
		// 日期选择器相关
		const dateMenuOpen = ref(false); // 下拉面板是否展开
		const dateActivatorRef = ref(null); // 触发元素引用
		/**
		 * 选择日期后回调（回填+关闭面板）
		 */
		const onDateSelect = (value) => {
		  if (value) {
		    //form.birthday = value; // 回填日期
		    dateMenuOpen.value = false; // 关闭下拉面板
		    // 可选：格式化日期（如转为 YYYY-MM-DD）
		    form.birthday = new Date(value).toISOString().split('T')[0];
		  }
		};
		// 提交表单
		const handleSubmit = async () => {
		  // 手动触发表单验证
		  const isValid = await formRef.value?.validate();
		  if (!isValid) return;
		
		  loading.value = true;
		
		  try {
		    // 发起 POST 请求（适配后端 INSERT ... RETURNING * 接口）
		    const response = await fetch('/api/addStudents', {
		      method: 'POST',
		      headers: {
		        'Content-Type': 'application/json'
		      },
		      body: JSON.stringify({
		        studentId: form.studentId,
		        name: form.name,
		        gender: form.gender,
		        birthday: form.birthday,
		        email: form.email,
		        phone: form.phone
		      })
		    });
		
		    // 检查 HTTP 状态
		    if (!response.ok) {
		      throw new Error(`服务器错误：${response.status}`);
		    }
		
		    // 解析响应（包含 RETURNING * 返回的插入数据）
		    const result = await response.json();
		
		    // 检查业务状态码
		    if (result.code !== 200) {
		      throw new Error(result.message || '添加学生失败');
		    }
				console.log(result);
		    // 提交成功处理
		    snackbar.message = `添加成功！`;
		    snackbar.color = 'success';
		    snackbar.show = true;
		
		    // 重置表单
		    handleReset();
		
		    // 可选：通知父组件更新列表
		    // emit('studentAdded', result.data);
		
		  } catch (error) {
		    // 错误处理
		    snackbar.message = `添加失败：${error.message}`;
		    snackbar.color = 'error';
		    snackbar.show = true;
		    console.error('提交失败：', error);
		  } finally {
		    // 结束加载状态
		    loading.value = false;
		  }
		};
		return {
			snackbar,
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
			handleReset
		};
	}
};
