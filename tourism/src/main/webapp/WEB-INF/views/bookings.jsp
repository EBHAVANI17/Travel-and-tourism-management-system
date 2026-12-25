<%@ include file="partials/header.jspf" %>
<section class="page-hero page-hero--short">
    <div class="container">
        <p class="eyebrow eyebrow--light">Hi <c:out value="${me.firstName}"/></p>
        <h1>My trips</h1>
    </div>
</section>
<section class="section section--tight">
    <div class="container">
        <c:choose>
            <c:when test="${empty bookings}">
                <div class="empty card">
                    <h3>No trips yet</h3>
                    <p class="muted">Your next adventure is a few clicks away.</p>
                    <a class="btn btn--primary" href="${ctx}/packages">Explore packages</a>
                </div>
            </c:when>
            <c:otherwise>
                <div class="trip-list">
                    <c:forEach items="${bookings}" var="b">
                        <article class="card trip" data-reveal>
                            <img src="${fn:startsWith(b.packageImage,'https://') ? '' : ctx.concat('/')}${fn:escapeXml(b.packageImage)}" alt="" width="160" height="110">
                            <div class="trip__body">
                                <p class="eyebrow"><c:out value="${b.reference}"/> &middot; <c:out value="${b.location}"/></p>
                                <h3><a href="${ctx}/packages/detail?id=${b.packageId}"><c:out value="${b.packageName}"/></a></h3>
                                <p class="muted">${b.travelDate} &rarr; ${b.returnDate} &middot; ${b.travelers} traveller${b.travelers == 1 ? '' : 's'} &middot; &#8377;<fmt:formatNumber value="${b.totalAmount}" pattern="#,##0"/></p>
                            </div>
                            <div class="trip__actions">
                                <span class="status status--${fn:toLowerCase(b.status)}">${b.status}</span>
                                <a class="btn btn--ghost btn--sm" href="${ctx}/bookings/confirmation?id=${b.id}">Details</a>
                                <c:if test="${b.cancellable}">
                                    <form method="post" action="${ctx}/bookings/cancel" data-confirm="Cancel this booking? This can't be undone.">
                                        <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
                                        <input type="hidden" name="id" value="${b.id}">
                                        <button class="btn btn--danger btn--sm" type="submit">Cancel</button>
                                    </form>
                                </c:if>
                            </div>
                        </article>
                    </c:forEach>
                </div>
            </c:otherwise>
        </c:choose>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
