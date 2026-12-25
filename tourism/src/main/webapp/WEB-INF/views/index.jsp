<%@ include file="partials/header.jspf" %>

<section class="hero">
    <div class="hero__bg" aria-hidden="true">
        <svg class="hero__scene" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMax slice">
            <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#0E3B43"/><stop offset=".6" stop-color="#1F6F6B"/><stop offset="1" stop-color="#F4B183"/>
                </linearGradient>
            </defs>
            <rect width="1440" height="720" fill="url(#sky)"/>
            <circle class="sun" cx="1080" cy="430" r="110" fill="#FFB86B" opacity=".9"/>
            <path class="hill hill--back" d="M0 520 L180 400 L340 470 L520 330 L700 450 L880 360 L1060 470 L1240 380 L1440 460 L1440 720 L0 720Z" fill="#164E52"/>
            <path class="hill hill--front" d="M0 600 Q240 520 480 590 T960 580 T1440 560 L1440 720 L0 720Z" fill="#0B2F35"/>
            <path class="wave" d="M0 660 Q120 640 240 660 T480 660 T720 660 T960 660 T1200 660 T1440 660 L1440 720 L0 720Z" fill="#2BB3A3" opacity=".25"/>
            <path class="flight-path" d="M80 260 C 420 120, 760 300, 1300 140" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="6 10"/>
            <g class="plane"><path d="M0 0 L22 6 L0 12 L5 6Z" fill="#fff"/></g>
        </svg>
    </div>
    <div class="container hero__grid">
        <div class="hero__copy">
            <p class="pill" data-reveal><span class="dot"></span> 100% verified agencies &middot; Free cancellation</p>
            <h1 data-reveal>Trips that feel planned <em>by a friend</em>, booked in minutes.</h1>
            <p class="lead" data-reveal>Discover hand-picked tours across India, compare honest all-in prices, and travel with day-by-day guidance and a 24/7 helpline.</p>
            <form class="search" action="${ctx}/packages" method="get" role="search" data-reveal>
                <label class="search__field">
                    <span>Where to?</span>
                    <input type="search" name="q" placeholder="Goa, Kerala, Rajasthan..." aria-label="Destination">
                </label>
                <label class="search__field">
                    <span>Trip style</span>
                    <select name="category" aria-label="Trip style">
                        <option value="">Any style</option>
                        <c:forEach items="${categories}" var="cat"><option><c:out value="${cat}"/></option></c:forEach>
                    </select>
                </label>
                <label class="search__field">
                    <span>Budget / person</span>
                    <select name="maxPrice" aria-label="Budget">
                        <option value="">Any budget</option>
                        <option value="10000">Under &#8377;10,000</option>
                        <option value="20000">Under &#8377;20,000</option>
                        <option value="30000">Under &#8377;30,000</option>
                    </select>
                </label>
                <button class="btn btn--primary btn--lg" type="submit">Find trips</button>
            </form>
            <ul class="hero__trust" data-reveal>
                <li><strong>4.8&#9733;</strong> average rating</li>
                <li><strong>No</strong> hidden fees</li>
                <li><strong>24/7</strong> on-trip support</li>
            </ul>
        </div>
        <div class="hero__collage" data-tilt aria-hidden="true">
            <c:forEach items="${featured}" var="p" end="2" varStatus="s">
                <figure class="float-card float-card--${s.index + 1}">
                    <img src="${fn:startsWith(p.image,'https://') ? '' : ctx.concat('/')}${fn:escapeXml(p.image)}" alt="" width="280" height="180">
                    <figcaption><strong><c:out value="${p.location}"/></strong><span>&#8377;<fmt:formatNumber value="${p.price}" pattern="#,##0"/></span></figcaption>
                </figure>
            </c:forEach>
            <div class="float-badge"><span class="float-badge__icon">&#10003;</span><div><strong>Booking confirmed</strong><small>Kerala &middot; 2 travellers</small></div></div>
        </div>
    </div>
</section>

<section class="stats" aria-label="Travvy in numbers">
    <div class="container stats__grid">
        <div data-reveal><strong data-count="${stats.packages}">${stats.packages}</strong><span>curated packages</span></div>
        <div data-reveal><strong data-count="${stats.destinations}">${stats.destinations}</strong><span>states covered</span></div>
        <div data-reveal><strong data-count="${stats.travelers}">${stats.travelers}</strong><span>happy travellers</span></div>
        <div data-reveal><strong data-count="${stats.reviews}">${stats.reviews}</strong><span>verified reviews</span></div>
    </div>
</section>

<div class="marquee" aria-hidden="true">
    <div class="marquee__track">
        <span>Goa</span><span>Kerala</span><span>Rajasthan</span><span>Gokarna</span><span>Gujarat</span><span>Ladakh</span><span>Andaman</span><span>Meghalaya</span><span>Rishikesh</span><span>Hampi</span>
        <span>Goa</span><span>Kerala</span><span>Rajasthan</span><span>Gokarna</span><span>Gujarat</span><span>Ladakh</span><span>Andaman</span><span>Meghalaya</span><span>Rishikesh</span><span>Hampi</span>
    </div>
</div>

<section class="section" id="trips">
    <div class="container">
        <div class="section__head" data-reveal>
            <div>
                <p class="eyebrow">Trending now</p>
                <h2>Trips travellers love this season</h2>
            </div>
            <a class="btn btn--ghost" href="${ctx}/packages">See all packages &rarr;</a>
        </div>
        <div class="chips" data-reveal>
            <a class="chip chip--active" href="${ctx}/packages">All</a>
            <c:forEach items="${categories}" var="cat">
                <a class="chip" href="${ctx}/packages?category=${fn:escapeXml(cat)}"><c:out value="${cat}"/></a>
            </c:forEach>
        </div>
        <div class="grid grid--3">
            <c:forEach items="${featured}" var="p">
                <%@ include file="partials/package-card.jspf" %>
            </c:forEach>
        </div>
    </div>
</section>

<section class="section section--sand" id="how">
    <div class="container">
        <div class="section__head section__head--center" data-reveal>
            <p class="eyebrow">How it works</p>
            <h2>From daydream to departure in four steps</h2>
        </div>
        <ol class="steps">
            <li class="step" data-reveal><span class="step__num">01</span><h3>Discover</h3><p>Filter by destination, style, budget and trip length. Every package shows the full itinerary.</p></li>
            <li class="step" data-reveal><span class="step__num">02</span><h3>Compare</h3><p>All-in prices per person, what&rsquo;s included and excluded, and reviews from verified travellers only.</p></li>
            <li class="step" data-reveal><span class="step__num">03</span><h3>Book securely</h3><p>Pick a date and group size, see the total instantly and get a booking reference straight away.</p></li>
            <li class="step" data-reveal><span class="step__num">04</span><h3>Travel supported</h3><p>Packing lists, local tips and a 24/7 helpline. Cancel free online before your trip starts.</p></li>
        </ol>
    </div>
</section>

<section class="section">
    <div class="container split">
        <div data-reveal>
            <p class="eyebrow">The Travvy promise</p>
            <h2>Everything a traveller asks for, built in</h2>
            <p class="lead muted">We listened to hundreds of travellers. These are the things they want before handing over their money &mdash; so every trip on Travvy has them.</p>
            <a class="btn btn--dark" href="${ctx}/guide">Read the traveller guide</a>
        </div>
        <div class="features">
            <div class="feature" data-reveal><span class="feature__icon">&#8377;</span><h3>Transparent pricing</h3><p>One per-person price with inclusions listed. No surprise add-ons at checkout.</p></div>
            <div class="feature" data-reveal><span class="feature__icon">&#10003;</span><h3>Verified agencies</h3><p>Every partner is reviewed before listing. Reviews come only from real bookings.</p></div>
            <div class="feature" data-reveal><span class="feature__icon">&#8634;</span><h3>Flexible cancellation</h3><p>Cancel online any time before departure, straight from My trips.</p></div>
            <div class="feature" data-reveal><span class="feature__icon">&#9742;</span><h3>24/7 helpline</h3><p>Real people on call during your trip for delays, changes or emergencies.</p></div>
            <div class="feature" data-reveal><span class="feature__icon">&#9873;</span><h3>Local guidance</h3><p>Best season, safety notes, packing tips and etiquette for each destination.</p></div>
            <div class="feature" data-reveal><span class="feature__icon">&#9829;</span><h3>Safe for everyone</h3><p>Solo, family and women-friendly trips with vetted stays and transport.</p></div>
        </div>
    </div>
</section>

<c:if test="${not empty testimonials}">
<section class="section section--dark">
    <div class="container">
        <div class="section__head section__head--center" data-reveal>
            <p class="eyebrow eyebrow--light">Traveller stories</p>
            <h2>Real reviews from real trips</h2>
        </div>
        <div class="grid grid--3">
            <c:forEach items="${testimonials}" var="r">
                <blockquote class="quote" data-reveal>
                    <p class="quote__stars" aria-label="${r.rating} out of 5 stars"><c:forEach begin="1" end="${r.rating}">&#9733;</c:forEach></p>
                    <p>&ldquo;<c:out value="${r.comment}"/>&rdquo;</p>
                    <footer><span class="avatar avatar--lg"><c:out value="${r.initial}"/></span><div><strong><c:out value="${r.authorName}"/></strong><small><c:out value="${r.packageName}"/></small></div></footer>
                </blockquote>
            </c:forEach>
        </div>
    </div>
</section>
</c:if>

<section class="section" id="agencies">
    <div class="container agency-cta" data-reveal>
        <div>
            <p class="eyebrow">For travel agencies</p>
            <h2>Grow your agency with Travvy</h2>
            <ul class="ticks">
                <li>List packages with itineraries, inclusions and availability windows</li>
                <li>Receive bookings with traveller contact details instantly</li>
                <li>Confirm, complete or cancel bookings from one console</li>
                <li>Track revenue, pending requests and traveller numbers</li>
            </ul>
            <div class="btn-row">
                <a class="btn btn--primary btn--lg" href="${ctx}/register?type=agency">List your agency free</a>
                <a class="btn btn--ghost btn--lg" href="#contact">Talk to us</a>
            </div>
        </div>
        <div class="console-preview" aria-hidden="true">
            <div class="console-preview__bar"><span></span><span></span><span></span></div>
            <div class="console-preview__kpis"><div><small>Revenue</small><strong>&#8377;4.2L</strong></div><div><small>Pending</small><strong>7</strong></div><div><small>Travellers</small><strong>138</strong></div></div>
            <div class="console-preview__rows"><i></i><i></i><i></i><i></i></div>
        </div>
    </div>
</section>

<section class="section section--sand" id="faq">
    <div class="container narrow">
        <div class="section__head section__head--center" data-reveal>
            <p class="eyebrow">Questions</p>
            <h2>Good to know before you go</h2>
        </div>
        <div class="faq" data-reveal>
            <details><summary>Is the price per person final?</summary><p>Yes. The price shown covers everything listed under &ldquo;What&rsquo;s included&rdquo;. Items under &ldquo;Not included&rdquo; (usually flights and some meals) are paid separately.</p></details>
            <details><summary>How do I cancel a booking?</summary><p>Go to <a href="${ctx}/bookings">My trips</a> and press Cancel on any pending or confirmed booking before its travel date.</p></details>
            <details><summary>When is my booking confirmed?</summary><p>You get a booking reference immediately. The agency then confirms your dates, usually within a few hours, and the status updates in My trips.</p></details>
            <details><summary>Who can write reviews?</summary><p>Only travellers who booked that trip. This keeps ratings honest.</p></details>
            <details><summary>I run a travel agency. How do I join?</summary><p>Create a partner account, add your packages and start receiving bookings. Listing is free.</p></details>
        </div>
    </div>
</section>

<section class="section" id="contact">
    <div class="container split split--center">
        <div data-reveal>
            <p class="eyebrow">Need help planning?</p>
            <h2>Tell us your dream trip</h2>
            <p class="lead muted">Custom group tour, honeymoon or corporate offsite &mdash; a Travvy travel expert replies within 24 hours.</p>
        </div>
        <form class="card form" method="post" action="${ctx}/contact" data-reveal>
            <input type="hidden" name="_csrf" value="${sessionScope.csrfToken}">
            <label>Your name<input name="name" required maxlength="120" autocomplete="name"></label>
            <label>Email<input type="email" name="email" required maxlength="160" autocomplete="email"></label>
            <label>What are you planning?<textarea name="message" rows="4" required minlength="10" maxlength="2000" placeholder="e.g. 6 days in Kerala for a family of 4 in March"></textarea></label>
            <button class="btn btn--primary" type="submit">Send enquiry</button>
        </form>
    </div>
</section>

<%@ include file="partials/footer.jspf" %>
