/* =========================================================
   拾光音乐 · 公共交互与页面功能
   复用并扩展课程实训：
   1. 图片轮播：picArr、timer、showNext/showPre 的数组与定时器思路
   2. 选项卡：classList/className 控制 active 与内容显示
   3. 侧边栏：style.width、marginLeft、backgroundColor 与遮罩
   4. BOM/DOM：getElementById、querySelector、事件监听、Web Storage
   ========================================================= */
(function () {
    "use strict";

    var TRACKS = window.TRACKS || [];
    var $ = function (selector, root) { return (root || document).querySelector(selector); };
    var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

    function readJSON(key, fallback) {
        try {
            var value = localStorage.getItem(key);
            return value ? JSON.parse(value) : fallback;
        } catch (error) { return fallback; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* 隐私模式下静默降级 */ }
    }
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (char) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }
    function formatTime(seconds) {
        if (!isFinite(seconds)) { return "0:00"; }
        var min = Math.floor(seconds / 60);
        var sec = Math.floor(seconds % 60).toString().padStart(2, "0");
        return min + ":" + sec;
    }

    /* ---------- 全局 Toast 通知 ---------- */
    var toastBox = document.createElement("div");
    toastBox.className = "toast-box";
    toastBox.setAttribute("aria-live", "polite");
    document.body.appendChild(toastBox);
    window.showToast = function (message) {
        var toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = message;
        toastBox.appendChild(toast);
        setTimeout(function () {
            toast.classList.add("out");
            setTimeout(function () { toast.remove(); }, 350);
        }, 2400);
    };

    /* ---------- 深色模式：class/属性 + localStorage 记忆 ---------- */
    var root = document.documentElement;
    var savedTheme = localStorage.getItem("sg-theme");
    if (savedTheme === "dark") { root.setAttribute("data-theme", "dark"); }
    function updateThemeButton() {
        var button = $("#themeToggle");
        if (button) {
            button.textContent = root.getAttribute("data-theme") === "dark" ? "☀" : "☾";
            button.title = root.getAttribute("data-theme") === "dark" ? "切换到浅色模式" : "切换到深色模式";
        }
    }
    updateThemeButton();
    if ($("#themeToggle")) {
        $("#themeToggle").addEventListener("click", function () {
            var isDark = root.getAttribute("data-theme") === "dark";
            if (isDark) {
                root.removeAttribute("data-theme");
                localStorage.setItem("sg-theme", "light");
            } else {
                root.setAttribute("data-theme", "dark");
                localStorage.setItem("sg-theme", "dark");
            }
            updateThemeButton();
            window.showToast(isDark ? "已切换到浅色模式" : "已切换到深色模式");
        });
    }

    /* ---------- 当前页导航高亮 ---------- */
    var currentPage = document.body.getAttribute("data-page");
    $$(".nav-links a").forEach(function (link) {
        if (link.getAttribute("data-nav") === currentPage) { link.classList.add("active"); }
    });

    /* ---------- 侧边栏与遮罩：沿用第五章实训的 style 操作 ---------- */
    var sidebar = $("#mySidebar");
    var overlay = $("#sideOverlay");
    var mainContent = $("#mainContent");
    function openNav() {
        if (!sidebar) { return; }
        sidebar.style.width = "280px";
        overlay.classList.add("show");
        if (mainContent && window.innerWidth > 1050) { mainContent.style.marginLeft = "280px"; }
        document.body.classList.add("no-scroll");
    }
    function closeNav() {
        if (!sidebar) { return; }
        sidebar.style.width = "0";
        overlay.classList.remove("show");
        if (mainContent) { mainContent.style.marginLeft = "0"; }
        document.body.classList.remove("no-scroll");
    }
    window.openNav = openNav;
    window.closeNav = closeNav;
    if ($("#menuOpen")) { $("#menuOpen").addEventListener("click", openNav); }
    if ($("#menuClose")) { $("#menuClose").addEventListener("click", closeNav); }
    if (overlay) { overlay.addEventListener("click", closeNav); }
    $$(".side-link").forEach(function (link) { link.addEventListener("click", closeNav); });

    /* ---------- 顶部滚动进度、导航阴影、返回顶部进度环 ---------- */
    var backTop = $("#backTop");
    var progress = $("#scrollProgress");
    function handleScroll() {
        var top = window.scrollY || document.documentElement.scrollTop;
        var height = document.documentElement.scrollHeight - window.innerHeight;
        var percent = height > 0 ? Math.min(top / height, 1) : 0;
        if (progress) { progress.style.width = percent * 100 + "%"; }
        if ($(".navbar")) { $(".navbar").classList.toggle("scrolled", top > 10); }
        if (backTop) {
            backTop.classList.toggle("show", top > 360);
            backTop.style.setProperty("--progress", percent * 360 + "deg");
        }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    if (backTop) {
        backTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    /* ---------- 滚动渐显：IntersectionObserver ---------- */
    var revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add("show");
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: .12 }) : null;
    function setupReveal(rootNode) {
        $$(".reveal", rootNode).forEach(function (element) {
            if (revealObserver) { revealObserver.observe(element); }
            else { element.classList.add("show"); }
        });
    }
    setupReveal(document);

    /* ---------- 图片懒加载：data-src 进入视口才替换 ---------- */
    var imageObserver = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                var img = entry.target;
                img.src = img.getAttribute("data-src");
                img.removeAttribute("data-src");
                imageObserver.unobserve(img);
            }
        });
    }, { rootMargin: "160px" }) : null;
    function setupLazy(rootNode) {
        $$("img[data-src]", rootNode).forEach(function (img) {
            if (imageObserver) { imageObserver.observe(img); }
            else { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
        });
    }
    setupLazy(document);

    /* ---------- 通用模态框与图片预览 ---------- */
    var modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = '<div class="modal-backdrop" data-modal-close></div><div class="modal-dialog"><button class="modal-close" data-modal-close aria-label="关闭">×</button><div id="modalContent"></div></div>';
    document.body.appendChild(modal);
    window.openModal = function (html) {
        $("#modalContent", modal).innerHTML = html;
        modal.classList.add("show");
        document.body.classList.add("no-scroll");
    };
    function closeModal() {
        modal.classList.remove("show");
        if (!overlay || !overlay.classList.contains("show")) { document.body.classList.remove("no-scroll"); }
    }
    modal.addEventListener("click", function (event) {
        if (event.target.hasAttribute("data-modal-close")) { closeModal(); }
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") { closeModal(); closeNav(); }
    });

    /* ---------- 首页打字机 ---------- */
    var typewriter = $("#typewriter");
    if (typewriter) {
        var lines = ["听见古典，也听见校园里的日常。", "每一段旋律，都值得被慢慢收藏。", "基于原创PSD设计与本地Web Storage。"];
        var lineIndex = 0, charIndex = 0, deleting = false;
        (function typeTick() {
            var text = lines[lineIndex];
            if (!deleting) {
                typewriter.textContent = text.slice(0, ++charIndex);
                if (charIndex === text.length) { deleting = true; setTimeout(typeTick, 1700); return; }
            } else {
                typewriter.textContent = text.slice(0, --charIndex);
                if (charIndex === 0) { deleting = false; lineIndex = (lineIndex + 1) % lines.length; }
            }
            setTimeout(typeTick, deleting ? 32 : 105);
        })();
    }

    /* ---------- 首页轮播：由实训 picArr + timer 版本扩展 ---------- */
    var heroSlider = $("#heroSlider");
    if (heroSlider) {
        var picArr = $$(".phone-slide", heroSlider);
        var timer = null;
        var picIndex = 0;
        var dotsBox = $("#heroDots");
        picArr.forEach(function (_, index) {
            var dot = document.createElement("button");
            dot.type = "button";
            dot.setAttribute("aria-label", "切换到第" + (index + 1) + "张");
            dot.addEventListener("click", function () { showPic(index); restartTimer(); });
            dotsBox.appendChild(dot);
        });
        var dots = $$("button", dotsBox);
        function showPic(index) {
            picIndex = (index + picArr.length) % picArr.length;
            picArr.forEach(function (slide, i) { slide.classList.toggle("active", i === picIndex); });
            dots.forEach(function (dot, i) { dot.classList.toggle("on", i === picIndex); });
        }
        function showNext() { showPic(picIndex + 1); }
        function showPre() { showPic(picIndex - 1); }
        function restartTimer() {
            clearInterval(timer);
            timer = setInterval(showNext, 3800);
        }
        $("#heroNext").addEventListener("click", function () { showNext(); restartTimer(); });
        $("#heroPrev").addEventListener("click", function () { showPre(); restartTimer(); });
        heroSlider.addEventListener("mouseenter", function () { clearInterval(timer); });
        heroSlider.addEventListener("mouseleave", restartTimer);
        var touchStartX = 0;
        heroSlider.addEventListener("touchstart", function (event) { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
        heroSlider.addEventListener("touchend", function (event) {
            var distance = event.changedTouches[0].clientX - touchStartX;
            if (Math.abs(distance) > 45) { distance < 0 ? showNext() : showPre(); restartTimer(); }
        }, { passive: true });
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) { clearInterval(timer); } else { restartTimer(); }
        });
        showPic(0);
        restartTimer();
    }

    /* ---------- 数字滚动统计 ---------- */
    var counters = $$("[data-count]");
    if (counters.length) {
        var countObserver = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) { return; }
                var element = entry.target;
                var target = Number(element.getAttribute("data-count"));
                var start = performance.now();
                function step(now) {
                    var ratio = Math.min((now - start) / 1100, 1);
                    element.textContent = Math.round(target * (1 - Math.pow(1 - ratio, 3)));
                    if (ratio < 1) { requestAnimationFrame(step); }
                }
                requestAnimationFrame(step);
                countObserver.unobserve(element);
            });
        }, { threshold: .5 }) : null;
        counters.forEach(function (counter) {
            if (countObserver) { countObserver.observe(counter); }
            else { counter.textContent = counter.getAttribute("data-count"); }
        });
    }

    /* ---------- 卡片3D倾斜：动态渲染后调用 ---------- */
    function setupTilt(rootNode) {
        $$('[data-tilt]', rootNode).forEach(function (card) {
            if (card.getAttribute("data-tilt-ready")) { return; }
            card.setAttribute("data-tilt-ready", "true");
            card.addEventListener("pointermove", function (event) {
                if (window.innerWidth < 800) { return; }
                var rect = card.getBoundingClientRect();
                var x = (event.clientX - rect.left) / rect.width - .5;
                var y = (event.clientY - rect.top) / rect.height - .5;
                card.style.transform = "perspective(800px) rotateX(" + (-y * 7) + "deg) rotateY(" + (x * 7) + "deg) translateY(-4px)";
            });
            card.addEventListener("pointerleave", function () { card.style.transform = ""; });
        });
    }
    setupTilt(document);

    /* ---------- 首页鼠标追光与音符跟随 ---------- */
    var hero = $(".hero");
    if (hero && window.matchMedia("(pointer:fine)").matches) {
        var noteCursor = document.createElement("div");
        noteCursor.id = "noteCursor";
        noteCursor.textContent = "♪";
        document.body.appendChild(noteCursor);
        hero.addEventListener("pointermove", function (event) {
            var rect = hero.getBoundingClientRect();
            hero.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width * 100) + "%");
            hero.style.setProperty("--my", ((event.clientY - rect.top) / rect.height * 100) + "%");
            noteCursor.style.left = (event.clientX + 18) + "px";
            noteCursor.style.top = (event.clientY + 14) + "px";
            noteCursor.style.opacity = "1";
        });
        hero.addEventListener("pointerleave", function () { noteCursor.style.opacity = "0"; });
    }

    /* =====================================================
       本地音乐播放器：播放/暂停、上下曲、进度、音量、倍速、循环
       ===================================================== */
    var favorites = readJSON("sg-favorites", []);
    var currentId = -1;
    var queue = TRACKS.map(function (track) { return track.id; });
    var player, audio, seekBar, volumeBar;

    function getTrack(id) { return TRACKS.find(function (track) { return track.id === Number(id); }); }
    function createPlayer() {
        player = document.createElement("section");
        player.className = "player";
        player.setAttribute("aria-label", "音乐播放器");
        player.innerHTML = '<audio id="audioElement" preload="metadata"></audio>' +
            '<div class="player-song"><img id="playerCover" src="images/placeholder.svg" alt="当前歌曲封面"><div><strong id="playerTitle">选择一首音乐</strong><small id="playerArtist">拾光合成实验室</small></div></div>' +
            '<div class="player-center"><div class="player-buttons"><button id="prevTrack" title="上一首">‹</button><button id="mainPlay" title="播放或暂停">▶</button><button id="nextTrack" title="下一首">›</button></div><div class="player-progress"><span id="currentTime">0:00</span><input id="seekBar" type="range" min="0" max="100" value="0" step="0.1" aria-label="播放进度"><span id="durationTime">0:00</span></div></div>' +
            '<div class="player-extra"><div class="equalizer" title="播放频谱动画"><i></i><i></i><i></i><i></i></div><button id="loopTrack" title="单曲循环">↻</button><select id="playRate" title="播放速度"><option value="0.75">0.75×</option><option value="1" selected>1.0×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select><span>🔊</span><input id="volumeBar" type="range" min="0" max="1" value="0.75" step="0.05" aria-label="音量"><button id="closePlayer" title="关闭播放器">×</button></div>';
        document.body.appendChild(player);
        audio = $("#audioElement", player);
        seekBar = $("#seekBar", player);
        volumeBar = $("#volumeBar", player);
        audio.volume = .75;

        $("#mainPlay", player).addEventListener("click", togglePlay);
        $("#prevTrack", player).addEventListener("click", playPrevious);
        $("#nextTrack", player).addEventListener("click", playNext);
        $("#closePlayer", player).addEventListener("click", function () {
            audio.pause();
            player.classList.remove("visible");
        });
        $("#loopTrack", player).addEventListener("click", function () {
            audio.loop = !audio.loop;
            this.style.color = audio.loop ? "#efad67" : "";
            window.showToast(audio.loop ? "已开启单曲循环" : "已关闭单曲循环");
        });
        $("#playRate", player).addEventListener("change", function () {
            audio.playbackRate = Number(this.value);
            window.showToast("播放速度：" + this.value + "×");
        });
        volumeBar.addEventListener("input", function () { audio.volume = Number(this.value); });
        seekBar.addEventListener("input", function () {
            if (audio.duration) { audio.currentTime = Number(this.value) / 100 * audio.duration; }
        });
        audio.addEventListener("loadedmetadata", function () { $("#durationTime", player).textContent = formatTime(audio.duration); });
        audio.addEventListener("timeupdate", function () {
            $("#currentTime", player).textContent = formatTime(audio.currentTime);
            seekBar.value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
        });
        audio.addEventListener("play", updatePlayUI);
        audio.addEventListener("pause", updatePlayUI);
        audio.addEventListener("ended", function () { if (!audio.loop) { playNext(); } });
        audio.addEventListener("error", function () { window.showToast("音频加载失败，请确认 audio 文件夹与网页放在一起"); });
    }

    function loadTrack(id, autoplay) {
        var track = getTrack(id);
        if (!track) { return; }
        if (!player) { createPlayer(); }
        currentId = track.id;
        audio.src = track.audio;
        audio.load();
        $("#playerCover", player).src = track.cover;
        $("#playerTitle", player).textContent = track.title;
        $("#playerArtist", player).textContent = track.artist;
        player.classList.add("visible");
        updatePlayUI();
        if (autoplay !== false) {
            var promise = audio.play();
            if (promise && promise.catch) {
                promise.catch(function () { window.showToast("请再次点击播放，浏览器需要用户操作后才能播放声音"); });
            }
        }
    }
    function togglePlay() {
        if (!player || currentId < 0) { loadTrack(queue[0] || 0, true); return; }
        if (audio.paused) { audio.play(); } else { audio.pause(); }
    }
    function playNext() {
        if (currentId < 0) { loadTrack(queue[0] || 0, true); return; }
        var position = queue.indexOf(currentId);
        loadTrack(queue[(position + 1 + queue.length) % queue.length], true);
    }
    function playPrevious() {
        if (currentId < 0) { loadTrack(queue[0] || 0, true); return; }
        var position = queue.indexOf(currentId);
        loadTrack(queue[(position - 1 + queue.length) % queue.length], true);
    }
    function updatePlayUI() {
        if (!player) { return; }
        var playing = !audio.paused;
        player.classList.toggle("playing", playing);
        $("#mainPlay", player).textContent = playing ? "❚❚" : "▶";
        $$('[data-play]').forEach(function (button) {
            var isCurrent = Number(button.getAttribute("data-play")) === currentId;
            button.textContent = isCurrent && playing ? "❚❚" : "▶";
            button.setAttribute("aria-label", isCurrent && playing ? "暂停" : "播放");
        });
        $$(".track-card").forEach(function (card) {
            card.classList.toggle("playing", Number(card.getAttribute("data-track")) === currentId && playing);
        });
    }
    function updateFavoriteUI() {
        $$('[data-favorite]').forEach(function (button) {
            var active = favorites.indexOf(Number(button.getAttribute("data-favorite"))) >= 0;
            button.classList.toggle("active", active);
            button.textContent = active ? "♥" : "♡";
            button.title = active ? "取消收藏" : "收藏";
        });
    }
    function toggleFavorite(id) {
        id = Number(id);
        var index = favorites.indexOf(id);
        if (index >= 0) {
            favorites.splice(index, 1);
            window.showToast("已取消收藏");
        } else {
            var track = getTrack(id);
            favorites.push(id);
            window.showToast("已收藏《 " + (track ? track.title : "歌曲") + "》");
        }
        writeJSON("sg-favorites", favorites);
        updateFavoriteUI();
        renderFavoriteList();
        var favoriteTab = $('.tab-btn[data-filter="收藏"].active');
        if (favoriteTab) { renderMusicCards(); }
    }

    /* 空格播放，左右方向键切歌；输入时不拦截 */
    document.addEventListener("keydown", function (event) {
        var tag = event.target.tagName.toLowerCase();
        if (["input", "textarea", "select", "button"].indexOf(tag) >= 0) { return; }
        if (event.code === "Space" && player && player.classList.contains("visible")) { event.preventDefault(); togglePlay(); }
        if (event.key === "ArrowRight" && player && player.classList.contains("visible")) { playNext(); }
        if (event.key === "ArrowLeft" && player && player.classList.contains("visible")) { playPrevious(); }
    });

    /* ---------- 曲目卡片模板与渲染 ---------- */
    function trackCard(track, detailed) {
        var isFavorite = favorites.indexOf(track.id) >= 0;
        return '<article class="track-card reveal" data-track="' + track.id + '" data-tilt>' +
            '<div class="cover-wrap"><img src="images/placeholder.svg" data-src="' + track.cover + '" alt="' + escapeHTML(track.title) + '封面">' +
            '<button class="play-fab" data-play="' + track.id + '" aria-label="播放">▶</button>' +
            '<button class="favorite-btn' + (isFavorite ? ' active' : '') + '" data-favorite="' + track.id + '" title="收藏">' + (isFavorite ? '♥' : '♡') + '</button></div>' +
            '<div class="track-body"><div class="track-meta"><span>' + escapeHTML(track.category) + '</span><span>' + formatTime(track.duration) + '</span></div>' +
            '<h3 class="track-title">' + escapeHTML(track.title) + '</h3><p class="track-artist">' + escapeHTML(track.artist) + '</p>' +
            (detailed ? '<p class="track-desc">' + escapeHTML(track.description) + '</p>' : '') +
            '<div class="track-actions"><button class="text-btn" data-detail="' + track.id + '">歌曲详情</button><span class="muted" style="font-size:11px">原创合成试听</span></div></div></article>';
    }
    function renderFeatured() {
        var featured = $("#featuredTracks");
        if (!featured) { return; }
        featured.innerHTML = TRACKS.slice(0, 4).map(function (track) { return trackCard(track, false); }).join("");
        setupLazy(featured);
        setupReveal(featured);
        setupTilt(featured);
        updateFavoriteUI();
    }
    renderFeatured();

    var musicGrid = $("#trackGrid");
    function renderMusicCards() {
        if (!musicGrid) { return; }
        var keyword = ($("#searchInput") ? $("#searchInput").value.trim().toLowerCase() : "");
        var activeTab = $(".tab-btn.active");
        var filter = activeTab ? activeTab.getAttribute("data-filter") : "全部";
        var sort = $("#sortSelect") ? $("#sortSelect").value : "default";
        var filtered = TRACKS.filter(function (track) {
            var matchesKeyword = (track.title + track.artist + track.category).toLowerCase().indexOf(keyword) >= 0;
            var matchesFilter = filter === "全部" || (filter === "收藏" ? favorites.indexOf(track.id) >= 0 : track.category === filter);
            return matchesKeyword && matchesFilter;
        });
        if (sort === "name") { filtered.sort(function (a, b) { return a.title.localeCompare(b.title, "zh-CN"); }); }
        if (sort === "duration-asc") { filtered.sort(function (a, b) { return a.duration - b.duration; }); }
        if (sort === "duration-desc") { filtered.sort(function (a, b) { return b.duration - a.duration; }); }
        queue = filtered.map(function (track) { return track.id; });
        $("#resultCount").textContent = "找到 " + filtered.length + " 首歌曲" + (filter === "收藏" ? " · 收藏保存在本机浏览器" : "");
        musicGrid.innerHTML = filtered.length ? filtered.map(function (track) { return trackCard(track, true); }).join("") : '<div class="empty-state">没有找到匹配的音乐。试试清空关键词，或先在歌曲右上角点击收藏。</div>';
        setupLazy(musicGrid);
        setupReveal(musicGrid);
        setupTilt(musicGrid);
        updateFavoriteUI();
        updatePlayUI();
    }
    if (musicGrid) {
        renderMusicCards();
        $("#searchInput").addEventListener("input", renderMusicCards);
        $("#sortSelect").addEventListener("change", renderMusicCards);
        $$(".tab-btn").forEach(function (button) {
            button.addEventListener("click", function () {
                $$(".tab-btn").forEach(function (item) { item.classList.remove("active"); });
                button.classList.add("active");
                renderMusicCards();
            });
        });
        $("#playFiltered").addEventListener("click", function () {
            if (!queue.length) { window.showToast("当前没有可播放的歌曲"); return; }
            loadTrack(queue[0], true);
        });
        $("#resetFilter").addEventListener("click", function () {
            $("#searchInput").value = "";
            $("#sortSelect").value = "default";
            $$(".tab-btn").forEach(function (item) { item.classList.toggle("active", item.getAttribute("data-filter") === "全部"); });
            renderMusicCards();
        });
    }

    /* ---------- 播放、收藏、详情、图片预览等全局事件 ---------- */
    document.addEventListener("click", function (event) {
        var playButton = event.target.closest("[data-play]");
        if (playButton) {
            var id = Number(playButton.getAttribute("data-play"));
            if (id === currentId && player) { togglePlay(); } else { loadTrack(id, true); }
            return;
        }
        var favoriteButton = event.target.closest("[data-favorite]");
        if (favoriteButton) { toggleFavorite(favoriteButton.getAttribute("data-favorite")); return; }
        var detailButton = event.target.closest("[data-detail]");
        if (detailButton) {
            var track = getTrack(detailButton.getAttribute("data-detail"));
            if (track) {
                window.openModal('<img src="' + track.cover + '" alt="' + escapeHTML(track.title) + '" style="width:130px;border-radius:15px;float:left;margin:0 18px 15px 0"><h3>' + escapeHTML(track.title) + '</h3><p>' + escapeHTML(track.description) + '</p><p style="margin-top:12px">分类：' + escapeHTML(track.category) + '<br>时长：' + formatTime(track.duration) + '<br>来源：本站程序合成原创示例音频</p><div style="clear:both;margin-top:20px"><button class="btn" data-play="' + track.id + '">▶ 播放这首</button></div>');
            }
            return;
        }
        var preview = event.target.closest("[data-image-preview]");
        if (preview) {
            window.openModal('<h3>' + escapeHTML(preview.getAttribute("data-title") || "设计预览") + '</h3><img src="' + preview.getAttribute("data-image-preview") + '" alt="设计大图" style="width:100%;border-radius:14px">');
            return;
        }
        var demoModal = event.target.closest("[data-demo-modal]");
        if (demoModal) {
            window.openModal('<h3>模态框特效</h3><p>这是一个可复用的对话框组件。点击右上角、背景区域或按 Esc 键都能关闭，打开时页面背景会锁定滚动。</p>');
            return;
        }
        var demoToast = event.target.closest("[data-demo-toast]");
        if (demoToast) { window.showToast("操作成功：这是一条自动消失的 Toast 通知"); }
    });

    /* ---------- 手风琴展开/收缩 ---------- */
    $$(".accordion-head").forEach(function (head) {
        head.addEventListener("click", function () {
            var item = head.parentElement;
            var body = $(".accordion-body", item);
            var isOpen = item.classList.toggle("open");
            body.style.maxHeight = isOpen ? body.scrollHeight + "px" : "0";
            head.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });
    });

    /* ---------- 我的收藏列表 ---------- */
    function renderFavoriteList() {
        var list = $("#favoriteList");
        if (!list) { return; }
        var tracks = favorites.map(getTrack).filter(Boolean);
        list.innerHTML = tracks.length ? tracks.map(function (track) {
            return '<div class="mini-track"><img src="' + track.cover + '" alt=""><span class="track-name">' + escapeHTML(track.title) + '</span><button data-play="' + track.id + '">▶</button><button data-favorite="' + track.id + '" title="取消收藏">♥</button></div>';
        }).join("") : '<p class="muted" style="padding:16px 0">暂无收藏，去音乐馆点击歌曲右上角的心形按钮吧。</p>';
    }
    renderFavoriteList();

    /* ---------- 创建与删除自定义歌单：localStorage 持久化 ---------- */
    var customForm = $("#playlistForm");
    function getCustomPlaylists() { return readJSON("sg-playlists", []); }
    function renderCustomPlaylists() {
        var box = $("#customPlaylists");
        if (!box) { return; }
        box.innerHTML = "";
        var items = getCustomPlaylists();
        if (!items.length) {
            box.innerHTML = '<p class="muted">还没有自建歌单。</p>';
            return;
        }
        items.forEach(function (item) {
            var row = document.createElement("div");
            row.className = "custom-item";
            var text = document.createElement("div");
            var title = document.createElement("strong");
            title.textContent = item.name;
            var desc = document.createElement("small");
            desc.textContent = item.description || "没有填写简介";
            text.appendChild(title);
            text.appendChild(desc);
            var del = document.createElement("button");
            del.className = "delete-btn";
            del.textContent = "删除";
            del.setAttribute("data-delete-playlist", item.id);
            row.appendChild(text);
            row.appendChild(del);
            box.appendChild(row);
        });
    }
    if (customForm) {
        renderCustomPlaylists();
        customForm.addEventListener("submit", function (event) {
            event.preventDefault();
            var name = $("#playlistName").value.trim();
            var description = $("#playlistDesc").value.trim();
            if (name.length < 2) {
                $("#playlistError").textContent = "歌单名称至少需要2个字符";
                return;
            }
            $("#playlistError").textContent = "";
            var items = getCustomPlaylists();
            items.unshift({ id: Date.now(), name: name, description: description });
            writeJSON("sg-playlists", items.slice(0, 20));
            customForm.reset();
            renderCustomPlaylists();
            window.showToast("歌单创建成功，已保存到本机");
        });
        $("#customPlaylists").addEventListener("click", function (event) {
            var button = event.target.closest("[data-delete-playlist]");
            if (!button) { return; }
            var id = Number(button.getAttribute("data-delete-playlist"));
            var items = getCustomPlaylists().filter(function (item) { return item.id !== id; });
            writeJSON("sg-playlists", items);
            renderCustomPlaylists();
            window.showToast("歌单已删除");
        });
    }

    /* ---------- 网页钢琴：Web Audio API 实时发声 ---------- */
    var piano = $("#piano");
    if (piano) {
        var audioContext = null;
        function playPianoKey(key) {
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) { window.showToast("当前浏览器不支持 Web Audio API"); return; }
            if (!audioContext) { audioContext = new AudioCtx(); }
            var frequency = Number(key.getAttribute("data-freq"));
            var oscillator = audioContext.createOscillator();
            var gain = audioContext.createGain();
            oscillator.type = "triangle";
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(.0001, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(.28, audioContext.currentTime + .02);
            gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + .8);
            oscillator.connect(gain);
            gain.connect(audioContext.destination);
            oscillator.start();
            oscillator.stop(audioContext.currentTime + .82);
            key.classList.add("pressed");
            setTimeout(function () { key.classList.remove("pressed"); }, 180);
            $("#noteDisplay").textContent = key.getAttribute("data-note");
        }
        $$(".piano-key", piano).forEach(function (key) {
            key.addEventListener("click", function () { playPianoKey(key); });
        });
        var keyMap = { a: 0, s: 1, d: 2, f: 3, g: 4, h: 5, j: 6 };
        document.addEventListener("keydown", function (event) {
            if (event.target.tagName.toLowerCase() === "input" || event.target.tagName.toLowerCase() === "textarea") { return; }
            var index = keyMap[event.key.toLowerCase()];
            if (index !== undefined) {
                var keys = $$(".piano-key", piano);
                if (keys[index]) { playPianoKey(keys[index]); }
            }
        });
    }

    updateFavoriteUI();
})();
