import axios from "axios";

import { API_BASE_URL, API_WITH_CREDENTIALS } from "@/config/env";

import { API_ENDPOINTS } from "@/constants/apiEndpoints";

import {
  getAccessToken,
  removeAccessToken,
  setAccessToken,
} from "@/utils/tokenStorage";

const DEFAULT_API_TIMEOUT_MS = 15000;
const configuredApiTimeoutMs = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS);
const API_TIMEOUT_MS =
  Number.isFinite(configuredApiTimeoutMs) && configuredApiTimeoutMs > 0
    ? configuredApiTimeoutMs
    : DEFAULT_API_TIMEOUT_MS;



/*
|--------------------------------------------------------------------------
| Endpoints which do not require access token
|--------------------------------------------------------------------------
*/

const authSkipEndpoints = [

  API_ENDPOINTS.AUTH.LOGIN,

  API_ENDPOINTS.AUTH.REGISTER,

  API_ENDPOINTS.AUTH.LOGOUT,

  API_ENDPOINTS.AUTH.REFRESH_TOKEN,

  API_ENDPOINTS.AUTH.FORGOT_PASSWORD,

  API_ENDPOINTS.AUTH.VERIFY_PASSWORD_OTP,

  API_ENDPOINTS.AUTH.RESET_PASSWORD,

  API_ENDPOINTS.AUTH.SEND_EMAIL_VERIFICATION,

  API_ENDPOINTS.AUTH.VERIFY_EMAIL,

  API_ENDPOINTS.AUTH.SEND_PHONE_OTP,

  API_ENDPOINTS.AUTH.VERIFY_PHONE_OTP,

];



/*
|--------------------------------------------------------------------------
| Main API Client
|--------------------------------------------------------------------------
*/

const apiClient = axios.create({

  baseURL: API_BASE_URL,

  timeout: API_TIMEOUT_MS,

  withCredentials: API_WITH_CREDENTIALS,

  headers: {

    "Content-Type": "application/json",

  },

});
const isApiDebugEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_API_DEBUG === "true";




/*
|--------------------------------------------------------------------------
| Refresh Client
|--------------------------------------------------------------------------
*/

const refreshClient = axios.create({

  baseURL: API_BASE_URL,

  timeout: API_TIMEOUT_MS,

  withCredentials: API_WITH_CREDENTIALS,

  headers: {

    "Content-Type": "application/json",

  },

});



let isRefreshing = false;

let refreshSubscribers = [];



const addRefreshSubscriber = (callback)=>{

  refreshSubscribers.push(callback);

};



const notifyRefreshSubscribers = (token)=>{

  refreshSubscribers.forEach(
    callback=>callback(token)
  );

  refreshSubscribers = [];

};



const rejectRefreshSubscribers = (error)=>{

  refreshSubscribers.forEach(
    callback=>callback(null,error)
  );

  refreshSubscribers = [];

};



const shouldSkipRefresh = (url="")=>{

  return authSkipEndpoints.some(
    endpoint=>url.includes(endpoint)
  );

};

const getBearerToken = (authorizationHeader = "") => {
  const [scheme, token] = String(authorizationHeader).split(" ");

  return scheme?.toLowerCase() === "bearer" ? token || null : null;
};

const getAuthorizationHeader = (headers) => {
  if (!headers) return "";

  return (
    headers.get?.("Authorization") ||
    headers.get?.("authorization") ||
    headers.Authorization ||
    headers.authorization ||
    ""
  );
};



/*
|--------------------------------------------------------------------------
| Attach User Token
|--------------------------------------------------------------------------
*/

apiClient.interceptors.request.use(
  (config) => {
    const accessToken = getAccessToken();

    if (isApiDebugEnabled) {
      console.log("========== API REQUEST ==========");
      console.log("Method:", config.method?.toUpperCase());
      console.log("Base URL:", config.baseURL);
      console.log("Endpoint:", config.url);
      console.log(
        "Full URL:",
        `${config.baseURL}${config.url}`
      );
      console.log(
        "Access Token:",
        accessToken ? "Present" : "Missing"
      );
      console.log("=================================");
    }

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);





/*
|--------------------------------------------------------------------------
| Handle Token Expiry
|--------------------------------------------------------------------------
*/

apiClient.interceptors.response.use(


(response)=>response,



async(error)=>{


 const originalRequest =
 error.config;



 const status =
 error.response?.status;



 if(

   !originalRequest ||

   status !== 401 ||

   originalRequest._retry ||

   shouldSkipRefresh(
     originalRequest.url
   )

 ){

   return Promise.reject(error);

 }



 originalRequest._retry = true;

 const tokenUsedForRequest =
 getBearerToken(
   getAuthorizationHeader(originalRequest.headers)
 ) || getAccessToken();



 if(isRefreshing){


   return new Promise(
    (resolve,reject)=>{


      addRefreshSubscriber(
        (token,refreshError)=>{


          if(
            refreshError ||
            !token
          ){

            reject(
              refreshError || error
            );

            return;

          }



          originalRequest.headers.Authorization =
          `Bearer ${token}`;



          resolve(
            apiClient(originalRequest)
          );


        }
      );


    }
   );


 }




 isRefreshing = true;



 try{


   const refreshResponse =
   await refreshClient.post(
     API_ENDPOINTS.AUTH.REFRESH_TOKEN
   );



   const newAccessToken =
   refreshResponse.data?.data?.accessToken;



   if(!newAccessToken){

     throw new Error(
       "Access token missing after refresh"
     );

   }



   setAccessToken(
     newAccessToken
   );



   notifyRefreshSubscribers(
     newAccessToken
   );



   originalRequest.headers.Authorization =
   `Bearer ${newAccessToken}`;



   return apiClient(
     originalRequest
   );


 }

 catch(refreshError){


   const currentAccessToken = getAccessToken();

   if(
     !currentAccessToken ||
     currentAccessToken === tokenUsedForRequest
   ){
     removeAccessToken();
   }



   rejectRefreshSubscribers(
     refreshError
   );



   return Promise.reject(
     refreshError
   );


 }

 finally{


   isRefreshing=false;


 }



}

);



export default apiClient;

export {
  refreshClient
};
