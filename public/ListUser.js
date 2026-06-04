const ListUsers = {
	template: `<v-btn append-icon="mdi-account-circle" color="deep-purple-darken-2" @click="getStudents">
  	加载数据
  </v-btn><v-btn append-icon="mdi-account-circle" color="deep-purple-darken-2" to="/AddUser">
  	添加学生
  </v-btn>
  <div v-if="workers.length === 0"><v-card text="努力造假中..."></v-card></div>
  <div v-else>
  	<v-data-table :items="workers"></v-data-table>
  </div>`,
	setup() {
		const workers = ref([]);		
		async function getStudents(){
			try {
			    // 发起 GET 请求
			    const response = await fetch('/api/getStudents', {
			      method: 'GET', // 默认 GET，可省略
			      headers: {
			        'Content-Type': 'application/json', // 声明请求类型
			        // 如需 Token 认证，添加请求头
			        // 'Authorization': 'Bearer ' + localStorage.getItem('token')
			      },
			      credentials: 'same-origin' // 携带同域 Cookie（如需跨域用 'include'）
			    });
			
			    // 检查响应状态（fetch 仅在网络错误时 reject，HTTP 404/500 仍会 resolve）
			    if (!response.ok) {
			      throw new Error(`HTTP 错误：${response.status}`);
			    }
			
			    // 解析 JSON 响应
			    const result = await response.json();
					console.log(result);
			    // 处理业务逻辑
			    if (result.code === 200) {
			      console.log('学生列表：', result.data);
			      workers.value = result.data; // 返回学生数据
			    } else {
			      throw new Error(result.message || '获取学生列表失败');
			    }
			  } catch (error) {
			    console.error('请求失败：', error.message);
			    alert('获取学生列表失败：' + error.message);
			    workers.value = []; // 兜底返回空数组
			  }
		}
		Vue.onMounted(async () => {
			//await getStudents();
		});
		return {
			getStudents,
			workers,
		};
	}
};


