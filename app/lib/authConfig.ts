import { Configuration, PublicClientApplication } from "@azure/msal-browser";

export const msalConfig: Configuration = {
  auth: {
    clientId: process.env.NEXT_PUBLIC_MSAL_CLIENT_ID || "",
    authority: "https://login.microsoftonline.com/common", // Hỗ trợ cả tài khoản cá nhân và tổ chức
    redirectUri: typeof window !== "undefined" ? window.location.origin : "/", // Chuyển hướng về trang chủ sau khi đăng nhập
  },
  cache: {
    cacheLocation: "sessionStorage",
    
  },
};

export const loginRequest = {
  scopes: ["User.Read", "Files.Read"]
};

export const msalInstance = new PublicClientApplication(msalConfig);