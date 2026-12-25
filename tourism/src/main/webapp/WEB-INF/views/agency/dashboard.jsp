<%@ include file="../partials/header.jspf" %>
<section class="page-hero page-hero--short">
    <div class="container section__head">
        <div>
            <p class="eyebrow eyebrow--light"><c:out value="${me.admin ? 'Administrator' : me.companyName}"/></p>
            <h1>Partner console</h1>
        </div>
        <a class="btn btn--primary" href="${ctx}/agency/packages/new">+ New package</a>
    </div>
</section>
<section class="section section--tight">
    <div class="container">
        <div class="kpis">
            <div class="card kpi" data-reveal><small>Confirmed revenue</small><strong>&#8377;<fmt:formatNumber value="${revenue}" pattern="#,##0"/></strong></div>
            <div class="card kpi" data-reveal><small>Pending requests</small><strong>${pending}</strong></div>
            <div class="card kpi" data-reveal><small>Travellers booked</small><strong>${travellers}</strong></div>
            <div class="card kpi" data-reveal><small>Packages</small><strong>${fn:length(packages)}</strong></div>
        </div>

        <h2 id="bookings" class="h3">Bookings</h2>
        <c:choose>
            <c:when test="${empty bookings}"><p class="muted card empty">No bookings yet. Share your package links to get started.</p></c:when>
            <c:otherwise>
            <div class="table-wrap card">
                <table class="table">
                    <thead><tr><th>Ref</th><th>Traveller</th><th>Package</th><th>Date</th><th>Pax</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                    <c:forEach items="${bookings}" var="b">
                        <tr>
                            <td><c:out value="${b.reference}"/></td>
                            <td><strong><c:out value="${b.customerName}"/></strong><br><small class="muted"><c:out value="${b.customerEmail}"/> &middot; <c:out value="${b.contactPhone}"/></small>
                                <c:if test="${not empty b.specialRequests}"><br><small class="request">&ldquo;<c:out value="${b.specialRequests}"/>&rdquo;</small></c:if></td>
                            <td><c:out value="${b.packageName}"/></td>
                            <td>${b.travelDate}</td>
                            <td>${b.travelers}</td>
                            <td>&#8377;<fmt:formatNumber value="${b.totalAmount}" pattern="#,##0"/></td>
                            <td><span class="status status--${fn:toLowerCase(b.status)}">${b.status}</span></td>
                            <td>
                                <form method="post" action="${ctx}/agency/bookings/status" class="status-form">
                                    <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
                                    <input type="hidden" name="id" value="${b.id}">
                                    <select name="status" aria-label="New status">
                                        <c:forEach items="${['PENDING','CONFIRMED','COMPLETED','CANCELLED']}" var="s">
                                            <option ${s == b.status ? 'selected' : ''}>${s}</option>
                                        </c:forEach>
                                    </select>
                                    <button class="btn btn--ghost btn--sm" type="submit">Update</button>
                                </form>
                            </td>
                        </tr>
                    </c:forEach>
                    </tbody>
                </table>
            </div>
            </c:otherwise>
        </c:choose>

        <h2 class="h3">Your packages</h2>
        <div class="table-wrap card">
            <table class="table">
                <thead><tr><th>Package</th><th>Category</th><th>Price</th><th>Days</th><th>Rating</th><th>Status</th><th></th></tr></thead>
                <tbody>
                <c:forEach items="${packages}" var="p">
                    <tr>
                        <td><a href="${ctx}/packages/detail?id=${p.id}"><strong><c:out value="${p.name}"/></strong></a><br><small class="muted"><c:out value="${p.location}"/></small></td>
                        <td><c:out value="${p.category}"/></td>
                        <td>&#8377;<fmt:formatNumber value="${p.price}" pattern="#,##0"/></td>
                        <td>${p.duration}</td>
                        <td>&#9733; ${p.avgRatingText} <small class="muted">(${p.reviewCount})</small></td>
                        <td><span class="status ${p.active ? 'status--confirmed' : 'status--cancelled'}">${p.active ? 'LIVE' : 'HIDDEN'}</span></td>
                        <td class="row-actions">
                            <a class="btn btn--ghost btn--sm" href="${ctx}/agency/packages/edit?id=${p.id}">Edit</a>
                            <form method="post" action="${ctx}/agency/packages/toggle">
                                <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
                                <input type="hidden" name="id" value="${p.id}">
                                <button class="btn btn--ghost btn--sm" type="submit">${p.active ? 'Hide' : 'Publish'}</button>
                            </form>
                        </td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </div>
    </div>
</section>
<%@ include file="../partials/footer.jspf" %>
