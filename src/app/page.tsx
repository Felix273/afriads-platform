import type { Metadata } from "next";
import { AccountLink } from "@/components/account-link";
import { CityNotes } from "@/components/city-notes";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./home.css";

export const metadata: Metadata = { title: { absolute: "AfriAds | Get your business seen" } };

// Every claim here must be true of the live product. When posting opens, remove the two "opens soon" lines.
export default function Home() {
  return (
    <div className="site">
      <link rel="preload" as="image" href="/photos/nairobi.webp" fetchPriority="high" />
      <link rel="preload" as="image" href="/photos/nairobi-front.webp" />
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        {/* Back to front: the city, a tint, the words, the nearer towers, a shade under the text. Both pictures are the same photo. */}
        <section className="hero">
          <img className="layer back" src="/photos/nairobi.webp" alt="Nairobi from above in warm evening light" width={1400} height={1550} />
          <div className="tint"></div>
          <h1><span>Get </span><span>seen.</span></h1>
          <img className="layer front" src="/photos/nairobi-front.webp" alt="" width={1400} height={1550} />
          <div className="shade"></div>
          <CityNotes />
          <div className="words"><p>Create your ad once, choose where it runs, and see what it brought in.</p><AccountLink className="btn" /><p className="note">Posting ads opens soon. You can try it today as a preview.</p></div>
        </section>

        <section className="say w"><p>You know your business better than anyone. <span>You should not need a different account, a different screen and a different report for every place you advertise.</span></p></section>

        <section className="make w" id="create"><div><h2>Create it once</h2><p className="lead">Add a picture or a video, say what you want to say, and choose who should see it. We fit it to each platform and show you how it will look.</p></div>
        <div className="edit"><img src="/photos/baker.webp" alt="A person holding a tablet beside a table of cake boxes" loading="lazy" /><div className="form" aria-label="Example of writing an ad"><p><b>What your ad says</b><span>Fresh cupcakes, baked this morning.</span></p><p><b>Headline</b><span>Cupcakes delivered today</span></p><div><b>Where to show it</b><ul className="pick"><li>Facebook</li><li>Instagram</li><li>TikTok</li><li>Google Search</li></ul></div></div></div></section>

        <section className="reach dark" id="reach"><div className="w top"><h2>Show it where people already are</h2><p className="lead">In the feed, between videos, or at the moment someone searches for what you sell.</p></div>
        <ul className="ads" tabIndex={0} aria-label="The same ad on four platforms">
        <li><h3>Facebook</h3><div className="ad"><div className="who"><i>A</i><p><strong>Amani Bakes</strong><small>Sponsored</small></p></div><img src="/photos/cupcakes.webp" alt="A cupcake in an open box" /><div className="ft">Cupcakes delivered today<span>Send message</span></div></div></li>
        <li><h3>Instagram</h3><div className="ad ig"><div className="who"><i>A</i><p><strong>Amani Bakes</strong><small>Sponsored</small></p></div><img src="/photos/cupcakes.webp" alt="" /><p className="bar">Send message</p><p><strong>Amani Bakes</strong> Fresh cupcakes, baked this morning.</p></div></li>
        <li><h3>TikTok</h3><div className="ad tt"><img src="/photos/cupcakes.webp" alt="" /><div><strong>Amani Bakes</strong>Fresh cupcakes, baked this morning.<span>Send message</span></div></div></li>
        <li><h3>Google Search</h3><div className="ad g"><p className="q">cake delivery near me</p><strong>Sponsored</strong><small>Amani Bakes</small><b>Cupcakes delivered today</b>Baked fresh every morning. Pick your flavours and send us a message.</div></li></ul>
        <p className="w soon">Posting opens soon, with Facebook and Instagram first. TikTok and Google Search follow. The ads shown are examples.</p></section>

        <section className="know" id="know"><div className="w top"><h2>Know what worked</h2><p className="lead">Follow your money from the ad to the sale. Put more behind what works, and stop what does not.</p></div>
        <div className="bands"><svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><path fill="#19c6b7" d="M0 60C400 60 500 10 1000 10V280C500 280 400 190 0 190Z"/><path fill="#0e1f35" d="M0 200C400 200 500 310 1000 310V390C500 390 400 330 0 330Z"/><path fill="#7f90a2" d="M0 340C400 340 500 450 1000 450V462C500 462 400 450 0 450Z"/></svg>
        <p className="in" style={{ top: "25%" }}>Weekend offer</p><p className="in" style={{ top: "53%", color: "#fff" }}>New arrivals</p><p className="in" style={{ top: "79%" }}>Holiday video</p>
        <p className="out" style={{ top: "29%" }}><mark>Do more of this</mark></p><p className="out" style={{ top: "70%" }}>Keep going</p><p className="out" style={{ top: "91%" }}>Try a new idea</p></div></section>

        <section className="for" id="for"><div className="w"><h2>Made for the way you work</h2></div>
        <div className="strip" aria-hidden="true"><i style={{ backgroundImage: "url(/photos/tailor.webp)", backgroundPosition: "50% 36%" }}></i><i style={{ backgroundImage: "url(/photos/boxes.webp)", backgroundSize: "112%", backgroundPosition: "60% 74%" }}></i><i style={{ backgroundImage: "url(/photos/office.webp)", backgroundPosition: "78% 50%" }}></i><i style={{ backgroundImage: "url(/photos/team.webp)", backgroundPosition: "60% 22%" }}></i></div>
        <div className="w"><ul>
        <li><img src="/photos/tailor.webp" alt="" loading="lazy" style={{ objectPosition: "50% 40%" }} /><h3>Shops and makers</h3><p>Bring people to your door, or to your WhatsApp.</p></li>
        <li><img src="/photos/boxes.webp" alt="" loading="lazy" style={{ objectPosition: "70% 72%" }} /><h3>Online sellers</h3><p>Turn a good picture into orders.</p></li>
        <li><img src="/photos/office.webp" alt="" loading="lazy" style={{ objectPosition: "75% 50%" }} /><h3>Professional services</h3><p>Be found when someone needs what you do.</p></li>
        <li><img src="/photos/team.webp" alt="" loading="lazy" style={{ objectPosition: "60% 22%" }} /><h3>Marketing teams</h3><p>Plan together, and share a report anyone can read.</p></li></ul></div></section>

        <section className="vow w" id="promise"><h2>What you can count on</h2><ul>
        <li><h3>Nothing runs until you say so</h3><p>You see the ad and the full cost before you approve it.</p></li>
        <li><h3>Your budget stays yours</h3><p>You pay each platform directly. Your ad money does not pass through us.</p></li>
        <li><h3>Plain words, honest answers</h3><p>If we do not know something, we say so. We never guess.</p></li></ul></section>

        <section className="end dark"><div className="pic" role="img" aria-label="A person leaning on a railing, looking at their phone"></div><div className="w txt"><h2>Your customers are out there.</h2><p className="lead">Let us help them find you.</p><AccountLink className="btn" /></div></section>
      </main>
      <SiteFooter />
    </div>
  );
}
