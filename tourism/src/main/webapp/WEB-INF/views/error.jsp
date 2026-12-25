<%@ page isErrorPage="true" %>
<% if (exception != null) application.log("Unhandled error on " + request.getAttribute("jakarta.servlet.error.request_uri"), exception); %>
<%@ include file="partials/header.jspf" %>
<c:set var="code" value="${requestScope['jakarta.servlet.error.status_code']}"/>
<section class="section confirm">
    <div class="container narrow center">
        <p class="error-code">${empty code ? 500 : code}</p>
        <c:choose>
            <c:when test="${code == 404}"><h1>This trail leads nowhere</h1><p class="muted">The page or trip you were looking for doesn&rsquo;t exist or is no longer available.</p></c:when>
            <c:when test="${code == 403}"><h1>Not allowed</h1><p class="muted"><c:out value="${requestScope['jakarta.servlet.error.message']}"/></p></c:when>
            <c:otherwise><h1>Something went wrong</h1><p class="muted">We&rsquo;ve hit a bump on the road. Please try again in a moment.</p></c:otherwise>
        </c:choose>
        <div class="btn-row btn-row--center"><a class="btn btn--primary" href="${ctx}/">Back to home</a><a class="btn btn--ghost" href="${ctx}/packages">Browse packages</a></div>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
