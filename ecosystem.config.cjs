module.exports = {
  apps: [
    {
      name: 'devs',
      script: 'npm',
      args: 'run start',
      cwd: '/var/www/html/dev.dustore.ru', // Ваш путь к проекту
      instances: 1, // Для начала достаточно 1, можно 'max' для кластера
      exec_mode: 'fork', // 'fork' или 'cluster'
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3000 // Укажите ваш порт
      }
    }
  ]
};
