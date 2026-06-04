const userIP = {
  template: `
    <div class="text-sm grey--text text--darken-2 mb-2">
      <div v-if="loadingLocation">定位中...</div>
      <div v-else-if="errorLocation" class="text-red">
        {{ errorLocation }}
      </div>
      <div v-else style="text-align:center; color="#585858";" >
	  <v-icon size="14">mdi-map-marker</v-icon>
		{{ location.province }} {{ location.city }}
      </div>
    </div>
  `,
  setup() {
    const location = Vue.ref({ province: "", city: "" });
    const loadingLocation = Vue.ref(false);
    const errorLocation = Vue.ref("");

    const CACHE_KEY = "user_location_cache";
    const CACHE_TTL = 5 * 60 * 1000;
	
	  async function getLocation() {
	    // 读取缓存
	    const cacheData = localStorage.getItem(CACHE_KEY);
	    if (cacheData) {
	      try {
	        const { data, time } = JSON.parse(cacheData);
	        if (Date.now() - time < CACHE_TTL) {
	          location.value = data;
	          return;
	        }
	      } catch (e) {}
	    }
	
	    loadingLocation.value = true;
	    errorLocation.value = "";
	
	    try {
	      const res = await fetch("/api/ip-location");
	      const result = await res.json();
	
	      if (result.code !== 200 || result.data.status !== "1") {
	        throw new Error(result.data?.info || "定位失败");
	      }
	
	      location.value = {
	        province: result.data.province,
	        city: result.data.city
	      };
			
			//存储用户所在省份和城市
			
			localStorage.setItem("user_province", JSON.stringify(result.data.province));
			const province = localStorage.getItem("user_province");
			console.log("省份：",province);
			localStorage.setItem("user_city", JSON.stringify(result.data.city));
			const city = localStorage.getItem("user_city");
			console.log("城市",city);
	
	      localStorage.setItem(
	        CACHE_KEY,
	        JSON.stringify({
	          data: location.value,
	          time: Date.now()
	        })
	      );
	    } catch (err) {
	      errorLocation.value = "定位失败：请检查后端接口";
	      console.error(err);
	    } finally {
	      loadingLocation.value = false;
	    }
	  }
	
	

  //   async function getLocation() {
  //     // 读取缓存
  //     const cacheData = localStorage.getItem(CACHE_KEY);
  //     if (cacheData) {
  //       try {
  //         const { data, time } = JSON.parse(cacheData);
  //         if (Date.now() - time < CACHE_TTL) {
  //           location.value = data;
  //           return;
  //         }
  //       } catch (e) {}
  //     }

  //     loadingLocation.value = true;
  //     errorLocation.value = "";

  //     try {
  //       const res = await fetch("/api/ip-location");
  //       const result = await res.json();

  //       if (result.code !== 200 || result.data.status !== "1") {
  //         throw new Error(result.data?.info || "定位失败");
  //       }

  //       location.value = {
  //         province: result.data.province,
  //         city: result.data.city
  //       };
		
		// //存储用户所在省份和城市
		
		// localStorage.setItem("user_province", JSON.stringify(result.data.province));
		// const province = localStorage.getItem("user_province");
		// console.log("省份：",province);
		// localStorage.setItem("user_city", JSON.stringify(result.data.city));
		// const city = localStorage.getItem("user_city");
		// console.log("城市",city);

  //       localStorage.setItem(
  //         CACHE_KEY,
  //         JSON.stringify({
  //           data: location.value,
  //           time: Date.now()
  //         })
  //       );
  //     } catch (err) {
  //       errorLocation.value = "定位失败：请检查后端接口";
  //       console.error(err);
  //     } finally {
  //       loadingLocation.value = false;
  //     }
  //   }

    Vue.onMounted(() => {
      getLocation();
    });

    return {
      location,
      loadingLocation,
      errorLocation
    };
  }
};