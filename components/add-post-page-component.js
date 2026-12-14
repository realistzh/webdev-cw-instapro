import { renderHeaderComponent } from "./header-component.js";
import { renderUploadImageComponent } from "./upload-image-component.js";

const MAX_LENGTH = 500;

export function renderAddPostPageComponent({ appEl, onAddPostClick }) {
  let imageUrl = "";

  appEl.innerHTML = `
    <div class="page-container">
      <div class="header-container"></div>
      <div class="form">
        <h3 class="form-title">Новый пост</h3>
        <div class="form-inputs">
          <div class="upload-image-container"></div>
          <textarea id="description-input" class="input textarea" rows="4"
            maxlength="${MAX_LENGTH}" placeholder="Расскажите, что на фото"></textarea>
          <p class="char-counter">0 / ${MAX_LENGTH}</p>
          <div class="form-error" role="alert"></div>
          <button class="button" id="add-button">Добавить</button>
        </div>
      </div>
    </div>
  `;

  renderHeaderComponent({
    element: appEl.querySelector(".header-container"),
  });

  renderUploadImageComponent({
    element: appEl.querySelector(".upload-image-container"),
    onImageUrlChange(newImageUrl) {
      imageUrl = newImageUrl;
    },
  });

  const input = appEl.querySelector("#description-input");
  const button = appEl.querySelector("#add-button");
  const errorEl = appEl.querySelector(".form-error");

  input.addEventListener("input", () => {
    appEl.querySelector(".char-counter").textContent =
      `${input.value.length} / ${MAX_LENGTH}`;
  });

  button.addEventListener("click", () => {
    const description = input.value.trim();
    errorEl.textContent = "";

    if (!imageUrl) {
      errorEl.textContent = "Выберите фото и дождитесь окончания загрузки";
      return;
    }
    if (!description) {
      errorEl.textContent = "Добавьте описание";
      return;
    }

    // Защита от повторной отправки
    button.disabled = true;
    button.textContent = "Публикую...";

    onAddPostClick({ description, imageUrl }).catch((error) => {
      console.error(error);
      errorEl.textContent = "Не удалось опубликовать пост, попробуйте ещё раз";
      button.disabled = false;
      button.textContent = "Добавить";
    });
  });
}
