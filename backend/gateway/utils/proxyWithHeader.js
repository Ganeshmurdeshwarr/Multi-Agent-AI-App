import proxy from "express-http-proxy";

export const proxyWithHeader = (serviceUrl) => {
  console.log("🔥 Gateway proxy timeout = 180000ms");

  return proxy(serviceUrl, {
    timeout: 180000,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      if (srcReq.user) {
        proxyReqOpts.headers["X-user-id"] = srcReq.user._id;
      }
      return proxyReqOpts;
    },
  });
};
