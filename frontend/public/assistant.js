(function () {

    const script = document.currentScript;

    if (!script) return;

    const userId = script.dataset.userId;

    const scriptUrl = new URL(
        script.src,
        window.location.href
    );

    const FRONTEND_URL = scriptUrl.origin;

    // Detect local development environment
    const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

    // Automatically select backend URL
    const BACKEND_URL = isLocalhost
        ? "http://localhost:8000"
        : (
            script.dataset.backendUrl ||
            "https://ai-virtual-assistant-backend-mqd6.onrender.com"
        );

    if (!userId || document.querySelector(".chatplug-popup")) {
        return;
    }


    // =========================================================
    // STATE
    // =========================================================

    let theme = "dark";

    let assistantConfig = null;
    let authorized = false;
    const conversation = [];


    // =========================================================
    // LOAD CSS
    // =========================================================

    const link = document.createElement("link");

    link.rel = "stylesheet";

    link.href = `${FRONTEND_URL}/assistant.css`;

    document.head.appendChild(link);

    const criticalStyle = document.createElement("style");

    criticalStyle.textContent = `
        .chatplug-popup {
            display: none;
            position: fixed !important;
            right: 18px !important;
            bottom: 98px !important;
            width: 360px !important;
            height: 580px !important;
            z-index: 999999 !important;
            overflow: hidden !important;
        }
        .chatplug-btn {
            position: fixed !important;
            right: 18px !important;
            bottom: 18px !important;
            width: 68px !important;
            height: 68px !important;
            z-index: 999999 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            overflow: hidden !important;
        }
        .chatplug-btn img,
        .chatplug-brand-logo,
        .chatplug-mic-icon {
            display: block !important;
            max-width: 100% !important;
            object-fit: contain !important;
        }
        .chatplug-btn img {
            width: 34px !important;
            height: 34px !important;
        }
    `;

    document.head.appendChild(criticalStyle);


    // =========================================================
    // CREATE POPUP
    // =========================================================

    const popup = document.createElement("div");

    popup.className = `chatplug-popup theme-${theme}`;

    popup.innerHTML = `
        <div class="chatplug-overlay"></div>

        <div class="chatplug-content">

            <div class="chatplug-top">

                <div class="chatplug-brand-wrap">

                    <img
                        class="chatplug-brand-logo"
                        src="${FRONTEND_URL}/chat-plug-logo.png"
                        alt="ChatPlug logo"
                        width="32"
                        height="32"
                    />

                </div>


                <div class="chatplug-orb-wrap">

                    <div class="chatplug-orb-glow"></div>

                    <div class="chatplug-orb"></div>

                </div>


                <h2 class="chatplug-title">
                    Hello! I'm ChatPlug
                </h2>


                <p class="chatplug-sub">
                    Your smart voice assistant.
                    <br />
                    Ask anything about this website.
                </p>


                <div class="chatplug-status">
                    Tap button to Speak
                </div>


                <div class="chatplug-wave">

                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>

                </div>


                <div class="chatplug-user-text"></div>

                <div class="chatplug-ai-text"></div>

            </div>


            <div class="chatplug-bottom">

                <button class="chatplug-mic">

                    <img
                        src="${FRONTEND_URL}/mic.svg"
                        alt="mic"
                        class="chatplug-mic-icon"
                    />

                </button>

            </div>

        </div>
    `;

    document.body.appendChild(popup);


    // =========================================================
    // FLOATING BUTTON
    // =========================================================

    const button = document.createElement("button");

    button.className = `chatplug-btn theme-${theme}`;

    button.innerHTML = `
        <img
            src="${FRONTEND_URL}/chat-plug-logo.png"
            alt="ChatPlug logo"
            width="34"
            height="34"
        />
    `;

    document.body.appendChild(button);


    // =========================================================
    // POPUP TOGGLE
    // =========================================================

    let open = false;

    button.onclick = () => {

        open = !open;

        popup.style.display = open
            ? "flex"
            : "none";

    };


    // =========================================================
    // WEBSITE CONTEXT
    // =========================================================

    // Discover actual same-origin links, including explicitly annotated SPA controls.
    const routeSelector = "a[href], [data-chatplug-route], [routerlink], [data-href]";
    const visibleControl = el => !el.closest(".chatplug-popup, .chatplug-btn, form, [hidden], [aria-hidden='true'], [inert], [data-chatplug-private]") &&
        !el.matches(":disabled, [aria-disabled='true'], [download]") &&
        el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
    const controlLabel = el => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0,120);
    const buildSiteMap = () => {
        const pages = new Map();
        for (const el of document.querySelectorAll(routeSelector)) {
            if (!visibleControl(el)) continue;
            const raw = el.getAttribute("data-chatplug-route") || el.getAttribute("href") || el.getAttribute("routerlink") || el.getAttribute("data-href");
            if (!raw || raw === "#") continue;
            try {
                const url = new URL(raw, location.href);
                if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) || url.username || url.password || url.search) continue;
                const path = url.pathname + url.hash;
                if (path.startsWith("//") || /[\\]/.test(path)) continue;
                if (!pages.has(path)) pages.set(path, { label: controlLabel(el) || path, path });
            } catch {}
        }
        return [...pages.values()].slice(0, 80).map((page, i) => ({ ...page, id: `r${i + 1}` }));
    };
    // Unknown JavaScript handlers cannot be safely executed automatically.
    const findNavigationControls = () => {
        const candidates = [...document.querySelectorAll("nav button, header button, [role='navigation'] button, nav [role='button'], header [role='button'], [role='navigation'] [role='button']")]
            .filter(el => visibleControl(el) && !el.matches(routeSelector) && el.getAttribute("type") !== "submit")
            .map(el => ({el, label: controlLabel(el)}))
            .filter(({label}) => label && !/logout|log out|sign out|delete|remove|pay|purchase|checkout|submit/i.test(label));
        return candidates.filter(c => candidates.filter(x => x.label === c.label).length === 1).slice(0,30);
    };

    const buildPageContext = () => {
        // Collect public-facing content only; never collect form values or assistant transcripts.
        const scope = document.querySelector("main, [role='main']") || document.body;
        const blocks = [...scope.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,dt,dd,td,th,figcaption,[data-chatplug-content]")]
            .filter(el => !el.closest(".chatplug-popup, .chatplug-btn, form, [hidden], [aria-hidden='true'], [data-chatplug-private]"))
            .filter(el => el.getClientRects().length && getComputedStyle(el).visibility === "visible")
            .map(el => (el.innerText || "").trim()).filter(Boolean);
        return { title: document.title, pathname: location.pathname, text: blocks.join("\n").slice(0, 8000) };
    };

    const loadAssistant = async () => {

        try {

            const res =
                await fetch(
                    `${BACKEND_URL}/api/assistant/config/${encodeURIComponent(userId)}`
                );


            const data =
                await res.json();


            authorized = res.ok && !!data?.user;
            button.style.visibility = authorized ? "visible" : "hidden";
            if (authorized) {

                assistantConfig =
                    data.user;

                applyConfig();

            }

        } catch (error) {

            console.log(
                "Assistant Load Error:",
                error
            );

        }

    };


    // =========================================================
    // REFRESH ASSISTANT CONFIG
    // =========================================================

    const refreshAssistantConfig =
        async () => {

            if (!userId) return;


            try {

                const res =
                    await fetch(
                        `${BACKEND_URL}/api/assistant/config/${encodeURIComponent(userId)}`,
                        {
                            cache: "no-store"
                        }
                    );


                const data =
                    await res.json();


                const nextConfig =
                    data?.user;


                authorized = res.ok && !!nextConfig;
                button.style.visibility = authorized ? "visible" : "hidden";
                if (!authorized) {
                    popup.style.display = "none"; open = false;
                    return;
                }


                const configChanged =
                    !assistantConfig ||

                    assistantConfig.theme !==
                    nextConfig.theme ||

                    assistantConfig.assistantName !==
                    nextConfig.assistantName ||

                    assistantConfig.businessName !==
                    nextConfig.businessName;


                if (configChanged) {

                    assistantConfig =
                        nextConfig;

                    applyConfig();

                }

            } catch (error) {

                console.log(
                    "Assistant Config Refresh Error:",
                    error
                );

            }

        };


    // =========================================================
    // APPLY THEME
    // =========================================================

    const applyTheme =
        (nextTheme = "dark") => {

            theme =
                nextTheme || "dark";


            popup.className =
                `chatplug-popup theme-${theme}`;


            button.className =
                `chatplug-btn theme-${theme}`;

        };


    // =========================================================
    // APPLY CONFIG
    // =========================================================

    const applyConfig = () => {

        if (!assistantConfig) {
            return;
        }


        applyTheme(
            assistantConfig.theme ||
            "dark"
        );


        const title =
            popup.querySelector(
                ".chatplug-title"
            );


        if (title) {

            title.textContent =
                `Hello! I'm ${
                    assistantConfig.assistantName ||
                    "ChatPlug"
                }`;

        }


        const subTitle =
            popup.querySelector(
                ".chatplug-sub"
            );


        if (subTitle) {

            subTitle.textContent =
                `Welcome to ${
                    assistantConfig.businessName ||
                    "this website"
                }. Ask anything about this website.`;

        }

    };


    button.style.visibility = "hidden";
    loadAssistant();

    setInterval(
        refreshAssistantConfig,
        30000
    );


    // =========================================================
    // ELEMENTS
    // =========================================================

    const status =
        popup.querySelector(
            ".chatplug-status"
        );


    const wave =
        popup.querySelector(
            ".chatplug-wave"
        );


    const userText =
        popup.querySelector(
            ".chatplug-user-text"
        );


    const aiText =
        popup.querySelector(
            ".chatplug-ai-text"
        );


    const mic =
        popup.querySelector(
            ".chatplug-mic"
        );


    // =========================================================
    // TEXT TO SPEECH
    // =========================================================

    const speak = (text) => {

        window.speechSynthesis.cancel();


        aiText.innerText =
            text;


        status.innerText =
            "AI Speaking...";


        const speech =
            new SpeechSynthesisUtterance(
                text
            );


        speech.lang =
            "en-US";


        speech.rate =
            1;


        speech.pitch =
            1;


        speech.volume =
            1;


        speech.onend = () => {

            status.innerText =
                "Tap button to Speak";


            wave.style.opacity =
                "0";

        };


        window.speechSynthesis.speak(
            speech
        );

    };


    // =========================================================
    // SPEECH RECOGNITION
    // =========================================================

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


    if (!SpeechRecognition) {

        status.innerText =
            "Speech Recognition not supported";

    } else {

        const recognition =
            new SpeechRecognition();


        recognition.lang =
            "en-US";


        recognition.continuous =
            false;


        recognition.interimResults =
            false;


        // =====================================================
        // MICROPHONE
        // =====================================================

        mic.onclick = () => {
            if (!authorized) return;

            try {

                wave.style.opacity =
                    "1";


                status.innerText =
                    "Listening...";


                userText.innerText =
                    "";


                aiText.innerText =
                    "";


                recognition.start();

            } catch (error) {

                console.log(
                    "Recognition Start Error:",
                    error
                );

            }

        };


        // =====================================================
        // SPEECH RESULT
        // =====================================================

        recognition.onresult =
            (e) => {

                const text =
                    e.results[0][0]
                        .transcript
                        .trim();


                userText.innerText =
                    "You: " + text;


                recognition.stop();


                setTimeout(
                    async () => {

                        try {

                            status.innerText =
                                "Thinking...";


                            // ---------------------------------
                            // Detect explicit navigation
                            // ---------------------------------

                            const currentPage =
                                buildPageContext();


                            // ---------------------------------
                            // Website page map
                            // ---------------------------------

                            const siteMap =
                                buildSiteMap();


                            // ---------------------------------
                            // Combined context
                            // ---------------------------------

                            const pageContext =
                                JSON.stringify({

                                    currentPage,

                                    siteMap

                                });


                            // ---------------------------------
                            // Backend request
                            // ---------------------------------

                            const res =
                                await fetch(
                                    `${BACKEND_URL}/api/assistant/ask`,
                                    {

                                        method: "POST",

                                        headers: {

                                            "Content-Type":
                                                "application/json"

                                        },

                                        body:
                                            JSON.stringify({

                                                message:
                                                    text,

                                                userId,

                                                currentUrl:
                                                    window.location.origin + window.location.pathname,

                                                currentPath:
                                                    window.location.pathname,

                                                pageContext,
                                                siteMap,
                                                navigationControls: findNavigationControls().map(c => c.label)
                                            })

                                    }
                                );


                            const data =
                                await res.json();


                            console.log(
                                "ChatPlug response:",
                                data
                            );


                            // ---------------------------------
                            // Successful response
                            // ---------------------------------

                            if (data.success) {
                                conversation.push({role:"user",text:text.slice(0,1000)}, {role:"assistant",text:String(data.aiResponse || data.response || "").slice(0,1000)});
                                if (conversation.length > 6) conversation.splice(0, conversation.length - 6);

                                // ---------------------------------
                                // NAVIGATION
                                // ---------------------------------

                                if (
                                    data.action ===
                                    "navigate"
                                ) {

                                    const safePath = typeof data.path === "string" && /^\/(?!\/)/.test(data.path) && !/[\\\\\x00-\x20]/.test(data.path);
                                    const target = safePath && (siteMap.find(page => page.path === data.path) || (data.indexedDestination === true ? {path:data.path} : null));
                                    const available = () => target && (data.indexedDestination === true || buildSiteMap().some(page => page.path === target.path));
                                    if (!available()) {
                                        speak("That destination is no longer available.");
                                    } else if (location.pathname + location.hash === target.path) {
                                        speak("You are already on that page.");
                                    } else {
                                        speak(data.response || "Opening the page.");
                                        setTimeout(() => {
                                            const url = new URL(target.path, location.origin);
                                            if (url.origin === location.origin && !url.search && available()) location.assign(url.href);
                                            else speak("That destination is no longer available.");
                                        }, 1200);
                                    }

                                }

                                // ---------------------------------
                                // NORMAL AI RESPONSE
                                // ---------------------------------

                                else if (data.action === "guide") {
                                    const match = findNavigationControls().find(c => c.label === data.controlLabel);
                                    if (match) {
                                        match.el.scrollIntoView({block:"center", behavior:"smooth"});
                                        const old = match.el.style.outline;
                                        match.el.style.outline = "3px solid #2563eb";
                                        setTimeout(() => { match.el.style.outline = old; }, 5000);
                                        speak(`Please select ${match.label}. I have highlighted the control.`);
                                    } else speak("That control is no longer available.");
                                }
                                else {

                                    speak(
                                        data.aiResponse ||
                                        data.response ||
                                        "I couldn't find that information."
                                    );

                                }

                            }

                            // ---------------------------------
                            // Backend error
                            // ---------------------------------

                            else {

                                speak(
                                    data.message ||
                                    "I couldn't process that request."
                                );

                            }

                        } catch (error) {

                            console.log(
                                "Assistant Request Error:",
                                error
                            );


                            speak(
                                "AI Server Error"
                            );

                        }

                    },
                    500
                );

            };


        // =====================================================
        // SPEECH ERROR
        // =====================================================

        recognition.onerror =
            (error) => {

                console.log(
                    "Speech Recognition Error:",
                    error
                );


                status.innerText =
                    "Tap button to Speak";


                wave.style.opacity =
                    "0";

            };


        recognition.onend =
            () => {

                if (
                    status.innerText ===
                    "Listening..."
                ) {

                    status.innerText =
                        "Tap button to Speak";

                }

            };

    }

})();