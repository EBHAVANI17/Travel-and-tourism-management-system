<%@ include file="partials/header.jspf" %>
<section class="section confirm">
    <div class="container narrow">
        <div class="card confirm__card" data-reveal>
            <div class="confirm__check" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27 l7 7 l15 -16"/></svg></div>
            <h1>You&rsquo;re going to <c:out value="${booking.location}"/>!</h1>
            <p class="muted">Booking reference <strong><c:out value="${booking.reference}"/></strong> &middot; Status <span class="status status--${fn:toLowerCase(booking.status)}">${booking.status}</span></p>
            <img class="confirm__img" src="${fn:startsWith(booking.packageImage,'https://') ? '' : ctx.concat('/')}${fn:escapeXml(booking.packageImage)}" alt="">
            <dl class="summary">
                <div><dt>Trip</dt><dd><c:out value="${booking.packageName}"/></dd></div>
                <div><dt>Dates</dt><dd>${booking.travelDate} &rarr; ${booking.returnDate}</dd></div>
                <div><dt>Travellers</dt><dd>${booking.travelers}</dd></div>
                <div><dt>Contact</dt><dd><c:out value="${booking.contactPhone}"/></dd></div>
                <c:if test="${not empty booking.specialRequests}"><div><dt>Requests</dt><dd><c:out value="${booking.specialRequests}"/></dd></div></c:if>
                <div class="summary__total"><dt>Total</dt><dd>&#8377;<fmt:formatNumber value="${booking.totalAmount}" pattern="#,##0.00"/></dd></div>
            </dl>
            <h2 class="h3">What happens next</h2>
            <ol class="next-steps">
                <li>The agency reviews your request and confirms your dates (usually within a few hours).</li>
                <li>You&rsquo;ll see the status change to <strong>Confirmed</strong> in My trips.</li>
                <li>Read the <a href="${ctx}/guide">traveller guide</a> for packing and safety tips.</li>
            </ol>
            <div class="btn-row btn-row--center">
                <a class="btn btn--primary" href="${ctx}/bookings">Go to My trips</a>
                <button class="btn btn--ghost" type="button" data-print>Print confirmation</button>
            </div>
        </div>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
