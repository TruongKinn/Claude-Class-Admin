// App gửi theme và chế độ sáng/tối đang chọn qua địa chỉ; nhớ lại cho các bước sau.
(function () {
  var KEY = 'class-admin.look';
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var look = {};
  try {
    look = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    look = {};
  }
  if (/^[a-z]+$/.test(query.get('ca_theme') || '')) look.theme = query.get('ca_theme');
  if (/^(light|dark|auto)$/.test(query.get('ca_mode') || '')) look.mode = query.get('ca_mode');

  var system = window.matchMedia('(prefers-color-scheme: dark)');
  function dark() {
    return look.mode === 'dark' || ((look.mode || 'auto') === 'auto' && system.matches);
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(look));
    } catch (e) {
      /* Trình duyệt chặn lưu trữ: chỉ áp cho trang này. */
    }
  }
  function apply() {
    var theme = look.theme || 'ngoc';
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-mode', dark() ? 'dark' : 'light');
    root.setAttribute('data-grid', theme === 'voli' ? 'on' : 'off');
  }
  save();
  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('ca-mode');
    if (button) {
      button.addEventListener('click', function () {
        look.mode = dark() ? 'light' : 'dark';
        save();
        apply();
      });
    }
  });
})();
