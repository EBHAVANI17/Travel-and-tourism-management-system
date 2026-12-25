<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="bodyClass" value="auth-body" scope="request"/>
<%@ include file="partials/header.jspf" %>
<section class="auth">
    <div class="auth__art" aria-hidden="true">
        <img src="${ctx}/images/rajasthan.jpeg" alt="">
        <div class="auth__quote"><p>Join travellers and agencies planning better trips across India.</p><small>Free forever for travellers</small></div>
    </div>
    <div class="auth__panel">
        <form class="card form auth__form" method="post" action="${ctx}/register" data-reveal data-register>
            <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
            <h1>Create your account</h1>
            <div class="segmented" role="radiogroup" aria-label="Account type">
                <input type="radio" id="t-trav" name="accountType" value="TRAVELER" ${accountType != 'AGENCY' ? 'checked' : ''}><label for="t-trav">I&rsquo;m travelling</label>
                <input type="radio" id="t-agency" name="accountType" value="AGENCY" ${accountType == 'AGENCY' ? 'checked' : ''}><label for="t-agency">I run an agency</label>
            </div>
            <c:if test="${not empty error}"><p class="alert alert--error" role="alert"><c:out value="${error}"/></p></c:if>
            <label>Full name<input name="fullName" required maxlength="120" autocomplete="name" value="${fn:escapeXml(param.fullName)}"></label>
            <label class="agency-only">Agency name<input name="companyName" maxlength="160" autocomplete="organization" value="${fn:escapeXml(param.companyName)}"></label>
            <div class="form-row">
                <label>Username<input name="username" required pattern="[A-Za-z0-9_.]{3,30}" title="3-30 letters, numbers, dots or underscores" autocomplete="username" value="${fn:escapeXml(param.username)}"></label>
                <label>Phone <span class="muted">(optional)</span><input type="tel" name="phone" autocomplete="tel" value="${fn:escapeXml(param.phone)}"></label>
            </div>
            <label>Email<input type="email" name="email" required autocomplete="email" value="${fn:escapeXml(param.email)}"></label>
            <div class="form-row">
                <label>Password<input type="password" name="password" required minlength="8" maxlength="72" autocomplete="new-password"></label>
                <label>Confirm password<input type="password" name="confirm" required minlength="8" maxlength="72" autocomplete="new-password"></label>
            </div>
            <p class="muted small">At least 8 characters with a letter and a number.</p>
            <button class="btn btn--primary btn--block" type="submit">Create account</button>
            <p class="muted center">Already have an account? <a href="${ctx}/login">Sign in</a></p>
        </form>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
