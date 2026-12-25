<%@ include file="partials/header.jspf" %>
<section class="page-hero">
    <div class="container">
        <p class="eyebrow eyebrow--light">Traveller guide</p>
        <h1>Travel smarter, safer and happier</h1>
        <p class="lead">Practical guidance our travel experts share with every Travvy guest &mdash; before, during and after the trip.</p>
    </div>
</section>
<section class="section section--tight">
    <div class="container guide">
        <nav class="guide__toc card" aria-label="Guide sections">
            <a href="#before">Before you book</a><a href="#packing">Packing checklist</a><a href="#documents">Documents &amp; money</a><a href="#safety">Safety &amp; health</a><a href="#seasons">When to go</a><a href="#etiquette">Local etiquette</a><a href="#help">Getting help</a>
        </nav>
        <div class="guide__body">
            <article id="before" class="block" data-reveal><h2>1. Before you book</h2><ul class="ticks">
                <li>Read the full itinerary and the &ldquo;Not included&rdquo; list so you know the real cost.</li>
                <li>Check reviews &mdash; on Travvy they only come from people who actually booked.</li>
                <li>Match the trip pace to your group: adventure trips involve long walks or treks.</li>
                <li>Book 3&ndash;6 weeks ahead for peak season (Oct&ndash;Mar) and festival dates.</li></ul></article>
            <article id="packing" class="block" data-reveal><h2>2. Packing checklist</h2><div class="checklist">
                <label><input type="checkbox" data-persist="pack-id"> Photo ID (Aadhaar / passport)</label>
                <label><input type="checkbox" data-persist="pack-phone"> Phone, charger &amp; power bank</label>
                <label><input type="checkbox" data-persist="pack-meds"> Personal medicines &amp; first-aid kit</label>
                <label><input type="checkbox" data-persist="pack-sun"> Sunscreen, sunglasses, hat</label>
                <label><input type="checkbox" data-persist="pack-layers"> Light layers + one warm jacket</label>
                <label><input type="checkbox" data-persist="pack-shoes"> Comfortable walking shoes</label>
                <label><input type="checkbox" data-persist="pack-bottle"> Reusable water bottle</label>
                <label><input type="checkbox" data-persist="pack-copy"> Printed or offline booking confirmation</label>
            </div><p class="muted small">Your ticks are saved on this device.</p></article>
            <article id="documents" class="block" data-reveal><h2>3. Documents &amp; money</h2><ul class="ticks">
                <li>Carry a government photo ID &mdash; hotels and some permits (e.g. Kutch, Gir) require it.</li>
                <li>Foreign nationals need a valid passport and Indian visa; some regions need extra permits.</li>
                <li>UPI and cards work in cities; keep some cash for villages, markets and tips.</li>
                <li>Keep digital copies of IDs and your Travvy booking reference.</li></ul></article>
            <article id="safety" class="block" data-reveal><h2>4. Safety &amp; health</h2><ul class="ticks">
                <li>Drink bottled or filtered water; eat freshly cooked food.</li>
                <li>Follow lifeguard flags at beaches &mdash; seas are rough during monsoon.</li>
                <li>Share your itinerary with family; national emergency number is <strong>112</strong>.</li>
                <li>Use only the transport arranged in your package or licensed taxis.</li>
                <li>Consider travel insurance for adventure activities.</li></ul></article>
            <article id="seasons" class="block" data-reveal><h2>5. When to go</h2>
                <div class="table-wrap"><table class="table">
                    <thead><tr><th>Destination</th><th>Best months</th><th>Avoid</th></tr></thead>
                    <tbody>
                        <tr><td>Goa &amp; Gokarna</td><td>Nov &ndash; Feb</td><td>Jun &ndash; Sep (monsoon)</td></tr>
                        <tr><td>Kerala</td><td>Sep &ndash; Mar</td><td>Peak monsoon in Jun &ndash; Jul</td></tr>
                        <tr><td>Rajasthan</td><td>Oct &ndash; Mar</td><td>Apr &ndash; Jun (very hot)</td></tr>
                        <tr><td>Gujarat (Kutch, Gir)</td><td>Nov &ndash; Feb</td><td>Gir closes mid-Jun to mid-Oct</td></tr>
                    </tbody>
                </table></div></article>
            <article id="etiquette" class="block" data-reveal><h2>6. Local etiquette</h2><ul class="ticks">
                <li>Dress modestly and remove shoes at temples, mosques and homes.</li>
                <li>Ask before photographing people or inside religious sites.</li>
                <li>Bargain politely in markets, but not in fixed-price shops.</li>
                <li>Respect wildlife: no feeding, no flash, keep the noise down on safaris.</li></ul></article>
            <article id="help" class="block tips" data-reveal><h2>7. Getting help</h2>
                <p>Something not right on your trip? Contact your agency first using the details in your confirmation, or reach the Travvy helpline any time. You can cancel any booking online before its travel date from <a href="${ctx}/bookings">My trips</a>.</p>
                <a class="btn btn--primary" href="${ctx}/#contact">Contact a travel expert</a></article>
        </div>
    </div>
</section>
<%@ include file="partials/footer.jspf" %>
