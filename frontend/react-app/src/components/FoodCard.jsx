import { imagePath } from "../services/assets.js";

export default function FoodCard({ item }) {
  return (
    <article className="food-card">
      <a className="food-card-image" href={`food-details.html?item=${encodeURIComponent(item.detailKey)}`} aria-label={`View ${item.name} details`}>
        <span className={`food-sticker ${item.stickerClass}`}>{item.sticker}</span>
        {item.isAvailable === false && <span className="food-availability">Currently unavailable</span>}
        <img src={imagePath(item.image)} alt={item.alt} />
      </a>
      <div className="food-card-content">
        <div className="food-meta">
          <span className="rating"><span className="rating-stars" aria-label={`Rated ${item.rating} out of 5`}>★★★★★</span> {item.rating}</span>
          <span>{item.time}</span>
        </div>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="food-card-bottom">
          <strong className="food-price">₹{item.price}</strong>
          <a href={`food-details.html?item=${encodeURIComponent(item.detailKey)}`} className="btn btn-primary">View dish <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </article>
  );
}
