<#-- Khung trang theo thiết kế: thanh tiêu đề, khối giới thiệu bên trái, biểu mẫu bên phải. -->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <title>${msg("caAppName")}</title>
  <script src="${url.resourcesPath}/js/look.js"></script>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Lexend:wght@400;500;600;700;800&family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@500;600;700;800&display=swap">
  <#list properties.styles?split(' ') as style>
    <link href="${url.resourcesPath}/${style}" rel="stylesheet">
  </#list>
  <script type="importmap">
    { "imports": { "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js" } }
  </script>
  <#if scripts??>
    <#list scripts as script><script src="${script}"></script></#list>
  </#if>
  <script type="module">
    <#outputformat "JavaScript">
    import { startSessionPolling } from ${(url.resourcesPath + "/js/authChecker.js")?c};
    startSessionPolling(${url.ssoLoginInOtherTabsUrl?c});
    </#outputformat>
  </script>
  <#if authenticationSession??>
    <script type="module">
      <#outputformat "JavaScript">
      import { checkAuthSession } from ${(url.resourcesPath + "/js/authChecker.js")?c};
      checkAuthSession(${authenticationSession.authSessionIdHash?c});
      </#outputformat>
    </script>
  </#if>
</head>
<body data-page-id="login-${pageId}">
  <header>
    <div class="title">
      <p class="app">${msg("caAppName")}</p>
      <p class="sub">${msg("caSubtitle")}</p>
    </div>
    <#if realm.internationalizationEnabled && locale.supported?size gt 1>
      <#list locale.supported as l>
        <#if l.languageTag != lang>
          <a class="tool" href="${l.url}" aria-label="${msg("caSwitchLanguage")}">${l.languageTag?upper_case}</a>
        </#if>
      </#list>
    </#if>
    <button type="button" class="tool" id="ca-mode" aria-label="${msg("caSwitchMode")}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/></svg>
    </button>
  </header>
  <main>
    <section class="hero">
      <p class="headline">${msg("caHeadline")}</p>
      <p>${msg("caIntro")}</p>
    </section>
    <section class="card">
      <#if !(auth?has_content && auth.showUsername() && !auth.showResetCredentials())>
        <h1><#nested "header"></h1>
      <#else>
        <#nested "show-username">
        <p class="who">
          <strong>${auth.attemptedUsername}</strong>
          <a href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
        </p>
      </#if>
      <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
        <div class="alert alert-${message.type}" role="alert">${kcSanitize(message.summary)?no_esc}</div>
      </#if>
      <#nested "form">
      <#if auth?has_content && auth.showTryAnotherWayLink()>
        <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
          <input type="hidden" name="tryAnotherWay" value="on">
          <button type="submit" class="btn">${msg("doTryAnotherWay")}</button>
        </form>
      </#if>
      <#nested "socialProviders">
      <#if displayInfo><div class="info"><#nested "info"></div></#if>
    </section>
  </main>
</body>
</html>
</#macro>
