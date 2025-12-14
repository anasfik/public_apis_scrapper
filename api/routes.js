function getRoutes(app) {
  const routes = [];
  app._router.stack.forEach((middleware) => {
    if (middleware.route) {
      // Routes registered directly on the app
      const route = {
        path: middleware.route.path,
        methods: Object.keys(middleware.route.methods).filter(
          (method) => method !== "_all"
        ),
      };
      routes.push(route);
    } else if (middleware.name === "router") {
      // Routes registered on a router
      middleware.handle.stack.forEach((handler) => {
        if (handler.route) {
          const route = {
            path: `${middleware.regexp.source
              .replace(/\\\\/g, "/")
              .replace(/\(\?=\/\||\$\)/, "")
              .replace(/\/\^/, "")}${handler.route.path}`,
            methods: Object.keys(handler.route.methods).filter(
              (method) => method !== "_all"
            ),
          };
          routes.push(route);
        }
      });
    }
  });
  return routes;
}

module.exports = { getRoutes };
