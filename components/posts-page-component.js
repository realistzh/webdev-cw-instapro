import { POSTS_PAGE, USER_POSTS_PAGE } from "../routes.js";
import { renderHeaderComponent } from "./header-component.js";
import { posts, goToPage, user, getToken } from "../index.js";
import { toggleLike } from "../api.js";
import { escapeHtml, formatDate } from "../helpers.js";

// «Нравится: Анна и ещё 2»
function getLikesText(likes) {
  if (likes.length === 0) return "<strong>0</strong>";
  const first = `<strong>${escapeHtml(likes[0].name)}</strong>`;
  return likes.length === 1
    ? first
    : `${first} и ещё <strong>${likes.length - 1}</strong>`;
}

function getLikesHtml(post) {
  return `
    <button data-post-id="${post.id}" class="like-button" aria-label="Нравится" aria-pressed="${post.isLiked}">
      <img src="./assets/images/${post.isLiked ? "like-active" : "like-not-active"}.svg" alt="">
    </button>
    <p class="post-likes-text">Нравится: ${getLikesText(post.likes)}</p>
  `;
}

function getPostHtml(post, isUserPage) {
  const name = escapeHtml(post.user.name);

  return `
    <li class="post" data-post-id="${post.id}">
      ${
        isUserPage
          ? ""
          : `
      <div class="post-header" data-user-id="${post.user.id}">
        <img src="${escapeHtml(post.user.imageUrl)}" class="post-header__user-image" alt="">
        <p class="post-header__user-name">${name}</p>
      </div>`
      }
      <div class="post-image-container">
        <img class="post-image" src="${escapeHtml(post.imageUrl)}" alt="Фото пользователя ${name}" loading="lazy">
      </div>
      <div class="post-likes">${getLikesHtml(post)}</div>
      <p class="post-text">
        <span class="user-name">${name}</span>
        ${escapeHtml(post.description)}
      </p>
      <p class="post-date">${formatDate(post.createdAt)}</p>
    </li>
  `;
}

// Шапка профиля на странице пользователя
function getUserHeaderHtml() {
  if (posts.length === 0) return "";
  const author = posts[0].user;
  return `
    <div class="posts-user-header">
      <img src="${escapeHtml(author.imageUrl)}" class="posts-user-header__user-image" alt="">
      <div>
        <p class="posts-user-header__user-name">${escapeHtml(author.name)}</p>
        <p class="posts-user-header__count">Публикаций: ${posts.length}</p>
      </div>
    </div>
  `;
}

export function renderPostsPageComponent({ appEl, isUserPage }) {
  appEl.innerHTML = `
    <div class="page-container">
      <div class="header-container"></div>
      ${isUserPage ? `<button class="link-button back-button">← Ко всем постам</button>` : ""}
      ${isUserPage ? getUserHeaderHtml() : ""}
      ${
        posts.length
          ? `<ul class="posts">${posts.map((post) => getPostHtml(post, isUserPage)).join("")}</ul>`
          : `<p class="empty-state">Здесь пока нет постов</p>`
      }
      <button class="button to-top-button" aria-label="Наверх">↑</button>
    </div>
  `;

  renderHeaderComponent({
    element: appEl.querySelector(".header-container"),
  });

  appEl
    .querySelector(".back-button")
    ?.addEventListener("click", () => goToPage(POSTS_PAGE));

  appEl
    .querySelector(".to-top-button")
    .addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" }),
    );

  for (const userEl of appEl.querySelectorAll(".post-header")) {
    userEl.addEventListener("click", () => {
      goToPage(USER_POSTS_PAGE, { userId: userEl.dataset.userId });
    });
  }

  for (const postEl of appEl.querySelectorAll(".post")) {
    initLikes(postEl);
  }
}

function initLikes(postEl) {
  const post = posts.find((item) => item.id === postEl.dataset.postId);
  const likesEl = postEl.querySelector(".post-likes");
  const imageBox = postEl.querySelector(".post-image-container");
  let isPending = false;

  const onLike = () => {
    if (!user) {
      alert("Чтобы поставить лайк, нужно авторизоваться");
      return;
    }
    // Пока ждём ответ, повторные клики не отправляем
    if (isPending) return;
    isPending = true;
    likesEl.classList.add("-loading");

    toggleLike({ token: getToken(), postId: post.id, isLiked: post.isLiked })
      .then((updatedPost) => {
        // Обновляем только этот пост, страница не прыгает
        post.likes = updatedPost.likes;
        post.isLiked = updatedPost.isLiked;
        likesEl.innerHTML = getLikesHtml(post);
      })
      .catch((error) => {
        console.error(error);
        alert("Не удалось изменить лайк, попробуйте ещё раз");
      })
      .finally(() => {
        isPending = false;
        likesEl.classList.remove("-loading");
      });
  };

  // Слушаем контейнер: кнопка внутри него перерисовывается
  likesEl.addEventListener("click", (event) => {
    if (event.target.closest(".like-button")) onLike();
  });

  // Двойной клик по фото ставит лайк (но не снимает)
  imageBox.addEventListener("dblclick", () => {
    if (user) {
      const heart = document.createElement("span");
      heart.className = "big-heart";
      heart.textContent = "♥";
      imageBox.append(heart);
      heart.addEventListener("animationend", () => heart.remove());
      if (post.isLiked) return;
    }
    onLike();
  });
}
