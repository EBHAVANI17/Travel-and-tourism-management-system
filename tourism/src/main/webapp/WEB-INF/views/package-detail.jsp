<%@ include file="partials/header.jspf" %>
<c:set var="imgSrc" value="${fn:startsWith(pkg.image,'https://') ? '' : ctx.concat('/')}${fn:escapeXml(pkg.image)}"/>
<section class="detail-hero">
    <img class="detail-hero__img" src="${imgSrc}" alt="">
    <div class="detail-hero__shade"></div>
    <div class="container detail-hero__content">
        <a class="back-link" href="${ctx}/packages">&larr; All packages</a>
        <p class="chip chip--glass"><c:out value="${pkg.category}"/></p>
        <h1><c:out value="${pkg.name}"/></h1>
        <p class="lead"><c:out value="${pkg.summary}"/></p>
        <ul class="meta">
            <li>&#128205; <c:out value="${pkg.location}"/></li>
            <li>&#128339; ${pkg.duration} days / ${pkg.nights} nights</li>
            <li>&#9733; <c:out value="${pkg.avgRatingText}"/> (${pkg.reviewCount} reviews)</li>
            <li>&#128101; Up to ${pkg.maxGroup} people</li>
            <c:if test="${not empty pkg.bestSeason}"><li>&#9728; Best: <c:out value="${pkg.bestSeason}"/></li></c:if>
        </ul>
    </div>
</section>

<section class="section section--tight">
    <div class="container detail">
        <div class="detail__main">
            <c:if test="${not pkg.active}"><p class="notice">This package is hidden from travellers.</p></c:if>
            <nav class="tabs" aria-label="Trip sections">
                <a href="#overview">Overview</a><a href="#itinerary">Itinerary</a><a href="#included">What&rsquo;s included</a><a href="#tips">Travel tips</a><a href="#reviews">Reviews</a>
            </nav>

            <article id="overview" class="block" data-reveal>
                <h2>Overview</h2>
                <p><c:out value="${pkg.description}"/></p>
                <p class="muted small">Operated by <strong><c:out value="${pkg.agencyName}"/></strong> &middot; Verified Travvy partner</p>
            </article>

            <c:if test="${not empty pkg.itineraryLines}">
            <article id="itinerary" class="block" data-reveal>
                <h2>Day-by-day itinerary</h2>
                <ol class="timeline">
                    <c:forEach items="${pkg.itineraryLines}" var="line">
                        <li><c:out value="${line}"/></li>
                    </c:forEach>
                </ol>
            </article>
            </c:if>

            <article id="included" class="block two-col" data-reveal>
                <div>
                    <h2>What&rsquo;s included</h2>
                    <ul class="ticks"><c:forEach items="${pkg.inclusionLines}" var="line"><li><c:out value="${line}"/></li></c:forEach></ul>
                </div>
                <div>
                    <h2>Not included</h2>
                    <ul class="crosses"><c:forEach items="${pkg.exclusionLines}" var="line"><li><c:out value="${line}"/></li></c:forEach></ul>
                </div>
            </article>

            <c:if test="${not empty pkg.tipLines}">
            <article id="tips" class="block tips" data-reveal>
                <h2>Travel tips from locals</h2>
                <ul><c:forEach items="${pkg.tipLines}" var="line"><li><c:out value="${line}"/></li></c:forEach></ul>
                <a href="${ctx}/guide">Read the full traveller guide &rarr;</a>
            </article>
            </c:if>

            <article id="reviews" class="block" data-reveal>
                <h2>Reviews <span class="muted">(${pkg.reviewCount})</span></h2>
                <c:if test="${canReview}">
                    <form class="card form review-form" method="post" action="${ctx}/reviews">
                        <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
                        <input type="hidden" name="packageId" value="${pkg.id}">
                        <fieldset class="stars-input">
                            <legend>How was your trip?</legend>
                            <c:forEach begin="1" end="5" var="i">
                                <c:set var="star" value="${6 - i}"/>
                                <input type="radio" id="star${star}" name="rating" value="${star}" required><label for="star${star}" title="${star} stars">&#9733;</label>
                            </c:forEach>
                        </fieldset>
                        <label>Your review<textarea name="comment" rows="3" minlength="10" maxlength="1000" required placeholder="What did you love? Any tips for other travellers?"></textarea></label>
                        <button class="btn btn--primary" type="submit">Post review</button>
                    </form>
                </c:if>
                <c:choose>
                    <c:when test="${empty reviews}"><p class="muted">No reviews yet. Reviews come only from travellers who booked this trip.</p></c:when>
                    <c:otherwise>
                        <c:forEach items="${reviews}" var="r">
                            <div class="review">
                                <span class="avatar avatar--lg"><c:out value="${r.initial}"/></span>
                                <div>
                                    <strong><c:out value="${r.authorName}"/></strong>
                                    <span class="quote__stars" aria-label="${r.rating} out of 5"><c:forEach begin="1" end="${r.rating}">&#9733;</c:forEach></span>
                                    <p><c:out value="${r.comment}"/></p>
                                    <small class="muted"><fmt:formatDate value="${r.createdAt}" pattern="d MMM yyyy"/> &middot; Verified booking</small>
                                </div>
                            </div>
                        </c:forEach>
                    </c:otherwise>
                </c:choose>
            </article>
        </div>

        <aside class="detail__aside">
            <form id="book" class="card booking-card" method="post" action="${ctx}/book" data-booking data-price="${pkg.price}">
                <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
                <input type="hidden" name="packageId" value="${pkg.id}">
                <p class="muted small">Price per person</p>
                <p class="booking-card__price">&#8377;<fmt:formatNumber value="${pkg.price}" pattern="#,##0"/></p>
                <label>Travel date
                    <input type="date" name="travelDate" required min="${today.isAfter(pkg.availableFrom) ? today : pkg.availableFrom}" max="${pkg.availableTo}">
                </label>
                <label>Travellers
                    <input type="number" name="travelers" value="2" min="1" max="${pkg.maxGroup}" required data-travelers>
                </label>
                <label>Contact phone
                    <input type="tel" name="phone" required value="${fn:escapeXml(me.phone)}" placeholder="+91 98xxxxxx" autocomplete="tel">
                </label>
                <label>Special requests <span class="muted">(optional)</span>
                    <textarea name="requests" rows="2" maxlength="500" placeholder="Dietary needs, room preference, celebrations..."></textarea>
                </label>
                <div class="booking-card__total"><span>Total</span><strong data-total>&#8377;<fmt:formatNumber value="${pkg.price * 2}" pattern="#,##0"/></strong></div>
                <c:choose>
                    <c:when test="${empty me}">
                        <a class="btn btn--primary btn--block" href="${ctx}/login?next=${fn:escapeXml('/packages/detail?id=')}${pkg.id}">Sign in to book</a>
                    </c:when>
                    <c:otherwise>
                        <button class="btn btn--primary btn--block" type="submit" ${pkg.active ? '' : 'disabled'}>Reserve now</button>
                    </c:otherwise>
                </c:choose>
                <ul class="booking-card__assure">
                    <li>&#10003; No payment taken until the agency confirms</li>
                    <li>&#10003; Free cancellation before travel</li>
                    <li>&#10003; 24/7 helpline during your trip</li>
                </ul>
            </form>
        </aside>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
