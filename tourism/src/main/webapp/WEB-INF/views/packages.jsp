<%@ include file="partials/header.jspf" %>
<section class="page-hero">
    <div class="container">
        <p class="eyebrow eyebrow--light">Explore</p>
        <h1>Find your next trip</h1>
        <p class="lead">Every price is per person and all-in for what&rsquo;s listed. Filter by what matters to you.</p>
    </div>
</section>
<section class="section section--tight">
    <div class="container">
        <form class="filters card" method="get" action="${ctx}/packages" role="search">
            <label>Search<input type="search" name="q" value="${fn:escapeXml(filter.query)}" placeholder="Destination or keyword"></label>
            <label>Style
                <select name="category">
                    <option value="">Any style</option>
                    <c:forEach items="${categories}" var="cat">
                        <option value="${fn:escapeXml(cat)}" ${cat == filter.category ? 'selected' : ''}><c:out value="${cat}"/></option>
                    </c:forEach>
                </select>
            </label>
            <label>Max budget (&#8377;)<input type="number" name="maxPrice" min="0" step="500" value="${filter.maxPrice}"></label>
            <label>Max days<input type="number" name="maxDays" min="1" max="60" value="${filter.maxDays}"></label>
            <label>Sort by
                <select name="sort">
                    <option value="">Recommended</option>
                    <option value="price_asc" ${filter.sort == 'price_asc' ? 'selected' : ''}>Price: low to high</option>
                    <option value="price_desc" ${filter.sort == 'price_desc' ? 'selected' : ''}>Price: high to low</option>
                    <option value="rating" ${filter.sort == 'rating' ? 'selected' : ''}>Top rated</option>
                    <option value="duration" ${filter.sort == 'duration' ? 'selected' : ''}>Shortest first</option>
                </select>
            </label>
            <div class="filters__actions">
                <button class="btn btn--primary" type="submit">Apply</button>
                <a class="btn btn--ghost" href="${ctx}/packages">Reset</a>
            </div>
        </form>

        <p class="results-count">${fn:length(packages)} trip${fn:length(packages) == 1 ? '' : 's'} found</p>
        <c:choose>
            <c:when test="${empty packages}">
                <div class="empty card">
                    <h3>No trips match those filters</h3>
                    <p class="muted">Try a higher budget or a different style &mdash; or tell us what you want and we&rsquo;ll plan it for you.</p>
                    <a class="btn btn--primary" href="${ctx}/#contact">Ask a travel expert</a>
                </div>
            </c:when>
            <c:otherwise>
                <div class="grid grid--3">
                    <c:forEach items="${packages}" var="p">
                        <%@ include file="partials/package-card.jspf" %>
                    </c:forEach>
                </div>
            </c:otherwise>
        </c:choose>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
