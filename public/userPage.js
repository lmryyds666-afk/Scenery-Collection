const UserPage = {
  template: `
    <div style="padding: 30px; max-width: 1200px; margin: 0 auto;">
      <h1 class="text-center mb-4">个人中心</h1>
      <div class="text-center">
        <h2 class="text-h5 font-weight-medium mb-3">欢迎回来，{{ userName }}</h2>
        <p class="text-body-1 text-grey">这里是你的个人专属页面</p>
      </div>

      <div class="d-flex justify-center mt-8">
        <v-card width="400" class="pa-6">
          <v-card-title class="text-center justify-center">个人信息</v-card-title>
          <v-card-text>
            <p class="text-body-1">头像可在右上角点击修改</p>
            <p class="text-body-1">用户名：{{ userName }}</p>
          </v-card-text>
        </v-card>
      </div>
    </div>
  `,
  setup() {
    const userName = ref('');

    onMounted(() => {
      const userInfo = localStorage.getItem('userInfo');
      if (userInfo) {
        const user = JSON.parse(userInfo);
        userName.value = user.name || '';
      }
    });

    return {
      userName
    };
  }
};