/* 拾光音乐 · 本地登录注册演示
   对应第四章“Web Storage 实现登录效果”实训并扩展注册、校验和会话。
   说明：账号只保存在当前浏览器，不连接服务器，不应用于真实密码。 */
(function () {
    "use strict";
    var $ = function (selector) { return document.querySelector(selector); };
    var $$ = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

    function getUsers() {
        try { return JSON.parse(localStorage.getItem("sg-users")) || []; }
        catch (error) { return []; }
    }
    function saveUsers(users) { localStorage.setItem("sg-users", JSON.stringify(users)); }
    function getCurrent() {
        try { return JSON.parse(sessionStorage.getItem("sg-current-user")); }
        catch (error) { return null; }
    }
    function setCurrent(user) { sessionStorage.setItem("sg-current-user", JSON.stringify(user)); }
    function hashText(text) {
        // 仅用于课程演示的散列处理，不替代服务端安全加密。
        var hash = 2166136261;
        var salted = "shiguang-course-demo::" + text;
        for (var i = 0; i < salted.length; i++) {
            hash ^= salted.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(16);
    }
    function toast(message) {
        if (window.showToast) { window.showToast(message); }
    }

    function updateUserEntry() {
        var current = getCurrent();
        $$(".user-entry").forEach(function (entry) {
            if (current) {
                entry.textContent = current.name + " · 退出";
                entry.href = "#logout";
                entry.title = "退出当前本地账号";
            } else {
                entry.textContent = "登录 / 注册";
                entry.href = "login.html";
                entry.title = "登录或注册";
            }
        });
        var sideUser = $("#sideUser");
        if (sideUser) { sideUser.textContent = current ? "当前用户：" + current.name : "当前状态：游客浏览"; }
    }
    document.addEventListener("click", function (event) {
        var entry = event.target.closest('.user-entry[href="#logout"]');
        if (entry) {
            event.preventDefault();
            sessionStorage.removeItem("sg-current-user");
            updateUserEntry();
            toast("已退出登录");
            if (document.body.getAttribute("data-page") === "login") { showAuthForms(); }
        }
    });
    updateUserEntry();

    if (document.body.getAttribute("data-page") !== "login") { return; }

    var authContent = $("#authContent");
    var loggedCard = $("#loggedCard");
    function showLogged() {
        var current = getCurrent();
        if (!current) { showAuthForms(); return; }
        authContent.style.display = "none";
        loggedCard.style.display = "block";
        $("#loggedName").textContent = current.name;
        $("#loggedAvatar").textContent = current.name.slice(0, 1).toUpperCase();
    }
    function showAuthForms() {
        authContent.style.display = "block";
        loggedCard.style.display = "none";
    }
    $("#logoutButton").addEventListener("click", function () {
        sessionStorage.removeItem("sg-current-user");
        updateUserEntry();
        showAuthForms();
        toast("已退出当前账号");
    });
    if (getCurrent()) { showLogged(); }

    /* 登录/注册选项卡 */
    $$(".auth-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
            $$(".auth-tab").forEach(function (item) { item.classList.remove("active"); });
            $$(".auth-panel").forEach(function (panel) { panel.classList.remove("active"); });
            tab.classList.add("active");
            $("#" + tab.getAttribute("data-auth-target")).classList.add("active");
        });
    });

    /* 密码显示/隐藏 */
    $$(".password-toggle").forEach(function (button) {
        button.addEventListener("click", function () {
            var input = $("#" + button.getAttribute("data-target"));
            var show = input.type === "password";
            input.type = show ? "text" : "password";
            button.textContent = show ? "隐藏" : "显示";
        });
    });

    /* 密码强度实时检测 */
    $("#regPassword").addEventListener("input", function () {
        var value = this.value;
        var level = 0;
        var label = "至少6位，需包含字母和数字";
        if (value.length >= 6) { level = 1; label = "较弱：建议增加长度"; }
        if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) { level = 2; label = "中等：可加入特殊符号"; }
        if (value.length >= 10 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value)) { level = 3; label = "较强：适合课程演示"; }
        $("#passwordStrength").setAttribute("data-level", level);
        $("#strengthLabel").textContent = label;
    });

    /* 注册 */
    $("#registerForm").addEventListener("submit", function (event) {
        event.preventDefault();
        var name = $("#regName").value.trim();
        var email = $("#regEmail").value.trim().toLowerCase();
        var password = $("#regPassword").value;
        var confirm = $("#regConfirm").value;
        var error = "";

        if (!/^[A-Za-z0-9_\u4e00-\u9fa5]{2,12}$/.test(name)) {
            error = "昵称需为2—12位中文、字母、数字或下划线";
        } else if (!/^[\w.-]+@[\w-]+(\.[\w-]+)+$/.test(email)) {
            error = "请输入正确的邮箱格式";
        } else if (password.length < 6 || password.length > 20 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            error = "密码需为6—20位，并同时包含字母和数字";
        } else if (password !== confirm) {
            error = "两次输入的密码不一致";
        } else if (!$("#agreeTerms").checked) {
            error = "请先阅读并同意本地演示说明";
        }
        var users = getUsers();
        if (!error && users.some(function (user) { return user.name.toLowerCase() === name.toLowerCase(); })) {
            error = "这个昵称已经注册过了";
        }
        if (!error && users.some(function (user) { return user.email === email; })) {
            error = "这个邮箱已经注册过了";
        }
        $("#registerError").textContent = error;
        if (error) { return; }

        users.push({ id: Date.now(), name: name, email: email, passwordHash: hashText(password), createdAt: new Date().toISOString() });
        saveUsers(users);
        setCurrent({ name: name, email: email });
        updateUserEntry();
        toast("注册成功，已自动登录");
        setTimeout(showLogged, 500);
        this.reset();
        $("#passwordStrength").setAttribute("data-level", 0);
    });

    /* 登录 */
    $("#loginForm").addEventListener("submit", function (event) {
        event.preventDefault();
        var account = $("#loginAccount").value.trim().toLowerCase();
        var password = $("#loginPassword").value;
        var users = getUsers();
        var user = users.find(function (item) {
            return item.name.toLowerCase() === account || item.email === account;
        });
        if (!account || !password) {
            $("#loginError").textContent = "请输入账号和密码";
            return;
        }
        if (!user || user.passwordHash !== hashText(password)) {
            $("#loginError").textContent = "账号或密码不正确，请检查后重试";
            return;
        }
        $("#loginError").textContent = "";
        if ($("#rememberAccount").checked) { localStorage.setItem("sg-remember-account", account); }
        else { localStorage.removeItem("sg-remember-account"); }
        setCurrent({ name: user.name, email: user.email });
        updateUserEntry();
        toast("欢迎回来，" + user.name);
        setTimeout(function () { location.href = "index.html"; }, 650);
    });

    /* 游客体验：无需注册即可演示登录后的导航状态 */
    $("#guestLogin").addEventListener("click", function () {
        setCurrent({ name: "游客", email: "" });
        updateUserEntry();
        toast("已进入游客体验模式");
        setTimeout(function () { location.href = "index.html"; }, 500);
    });

    var remembered = localStorage.getItem("sg-remember-account");
    if (remembered) {
        $("#loginAccount").value = remembered;
        $("#rememberAccount").checked = true;
    }
})();
