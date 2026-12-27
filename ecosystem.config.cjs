module.exports = {
  apps: [{
    name: "dustore-devs",
    script: "node_modules/next/dist/bin/next",
    args: "start -p 3000",
    cwd: "/var/www/html/dev.dustore.ru",
    interpreter: "none",
    env: { NODE_ENV: "production", PORT: 3000 },
    kill_timeout: 5000,
    max_restarts: 10
  }]
};
