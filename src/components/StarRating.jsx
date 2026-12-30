import { useState } from "react";
import "./StarRating.css";

export default function StarRating({
  rating = 0,
  setRating,
  readOnly = false
}) {

  const [hover, setHover] = useState(0);

  return (
    <div className={`star-rating ${readOnly ? "readonly" : ""}`}>

      {[1, 2, 3, 4, 5].map((star) => {

        // 피드 화면: 별점 조회 전용
        if (readOnly) {
          return (
            <span
              key={star}
              className={
                star <= rating
                  ? "star active"
                  : "star"
              }
            >
              ★
            </span>
          );
        }

        // 등록 화면: 별점 선택 가능
        return (
          <button
            type="button"
            key={star}
            className={
              star <= (hover || rating)
                ? "star active"
                : "star"
            }
            onClick={() => setRating(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${star}점`}
            aria-pressed={rating === star}
          >
            ★
          </button>
        );

      })}

      <span className="rating-score">
        {Number(rating).toFixed(1)}
      </span>

    </div>
  );
}