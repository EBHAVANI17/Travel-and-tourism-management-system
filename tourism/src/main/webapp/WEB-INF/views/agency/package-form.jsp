<%@ include file="../partials/header.jspf" %>
<section class="page-hero page-hero--short">
    <div class="container">
        <a class="back-link" href="${ctx}/agency">&larr; Partner console</a>
        <h1>${pkg.id == 0 ? 'New package' : 'Edit package'}</h1>
    </div>
</section>
<section class="section section--tight">
    <div class="container narrow">
        <form class="card form" method="post" action="${ctx}/agency/packages/${pkg.id == 0 ? 'new' : 'edit'}">
            <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
            <c:if test="${pkg.id != 0}"><input type="hidden" name="id" value="${pkg.id}"></c:if>
            <c:if test="${not empty error}"><p class="alert alert--error" role="alert"><c:out value="${error}"/></p></c:if>
            <fieldset><legend>Basics</legend>
                <label>Package name<input name="name" required maxlength="120" value="${fn:escapeXml(pkg.name)}"></label>
                <div class="form-row">
                    <label>Location (state / region)<input name="location" required maxlength="120" value="${fn:escapeXml(pkg.location)}"></label>
                    <label>Category
                        <select name="category" required>
                            <option value="">Choose...</option>
                            <c:forEach items="${allCategories}" var="cat"><option ${cat == pkg.category ? 'selected' : ''}>${cat}</option></c:forEach>
                        </select>
                    </label>
                </div>
                <label>One-line summary<input name="summary" required maxlength="255" value="${fn:escapeXml(pkg.summary)}"></label>
                <label>Description<textarea name="description" rows="4" required maxlength="5000"><c:out value="${pkg.description}"/></textarea></label>
            </fieldset>
            <fieldset><legend>Pricing &amp; availability</legend>
                <div class="form-row form-row--3">
                    <label>Price per person (&#8377;)<input type="number" name="price" min="1" step="0.01" required value="${pkg.price}"></label>
                    <label>Duration (days)<input type="number" name="duration" min="1" max="60" required value="${pkg.duration}"></label>
                    <label>Max group size<input type="number" name="maxGroup" min="1" max="200" required value="${pkg.maxGroup}"></label>
                </div>
                <div class="form-row form-row--3">
                    <label>Available from<input type="date" name="availableFrom" required value="${pkg.availableFrom}"></label>
                    <label>Available to<input type="date" name="availableTo" required value="${pkg.availableTo}"></label>
                    <label>Best season<input name="bestSeason" maxlength="80" placeholder="October to March" value="${fn:escapeXml(pkg.bestSeason)}"></label>
                </div>
            </fieldset>
            <fieldset><legend>Traveller guidance <span class="muted">(one item per line)</span></legend>
                <label>Itinerary<textarea name="itinerary" rows="6" placeholder="Day 1: Arrive and check in"><c:out value="${pkg.itinerary}"/></textarea></label>
                <div class="form-row">
                    <label>What&rsquo;s included<textarea name="inclusions" rows="5"><c:out value="${pkg.inclusions}"/></textarea></label>
                    <label>Not included<textarea name="exclusions" rows="5"><c:out value="${pkg.exclusions}"/></textarea></label>
                </div>
                <label>Travel tips<textarea name="travelTips" rows="4"><c:out value="${pkg.travelTips}"/></textarea></label>
            </fieldset>
            <fieldset><legend>Media</legend>
                <label>Image path<input name="image" required maxlength="255" value="${fn:escapeXml(pkg.image)}" placeholder="images/goa.jpeg or https://images.unsplash.com/..."></label>
                <c:if test="${me.admin}"><label class="check"><input type="checkbox" name="featured" ${pkg.featured ? 'checked' : ''}> Feature on the home page</label></c:if>
            </fieldset>
            <div class="btn-row"><button class="btn btn--primary" type="submit">Save package</button><a class="btn btn--ghost" href="${ctx}/agency">Cancel</a></div>
        </form>
    </div>
</section>
<%@ include file="../partials/footer.jspf" %>
