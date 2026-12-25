<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="bodyClass" value="auth-body" scope="request"/>
<%@ include file="partials/header.jspf" %>
<section class="auth">
    <div class="auth__art" aria-hidden="true">
        <img src="${ctx}/images/kerala.jpeg" alt="">
        <div class="auth__quote"><p>&ldquo;The houseboat night in Alleppey was pure magic.&rdquo;</p><small>Priya, travelled with Travvy</small></div>
    </div>
    <div class="auth__panel">
        <form class="card form auth__form" method="post" action="${ctx}/login" data-reveal>
            <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
            <c:if test="${not empty next}"><input type="hidden" name="next" value="${fn:escapeXml(next)}"></c:if>
            <h1>Welcome back</h1>
            <p class="muted">Sign in to book trips and manage your bookings.</p>
            <c:if test="${not empty error}"><p class="alert alert--error" role="alert"><c:out value="${error}"/></p></c:if>
            <label>Username or email<input name="login" required autocomplete="username" value="${fn:escapeXml(login)}" autofocus></label>
            <label>Password
                <span class="password-field"><input type="password" name="password" required autocomplete="current-password"><button type="button" class="password-toggle" data-password-toggle aria-label="Show password">Show</button></span>
            </label>
            <button class="btn btn--primary btn--block" type="submit">Sign in</button>
            <p class="muted center">New to Travvy? <a href="${ctx}/register">Create an account</a></p>
        </form>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
