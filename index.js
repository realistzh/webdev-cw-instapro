import { addPost, getPosts, getUserPosts } from "./api.js";
import { renderAddPostPageComponent } from "./components/add-post-page-component.js";
import { renderAuthPageComponent } from "./components/auth-page-component.js";
import {
  ADD_POSTS_PAGE,
  AUTH_PAGE,
  LOADING_PAGE,
  POSTS_PAGE,
  USER_POSTS_PAGE,
} from "./routes.js";
import { renderPostsPageComponent } from "./components/posts-page-component.js";
import { renderLoadingPageComponent } from "./components/loading-page-component.js";
import {
  getUserFromLocalStorage,
  removeUserFromLocalStorage,
  saveUserToLocalStorage,
} from "./helpers.js";

export let user = getUserFromLocalStorage();
export let page = null;
export let posts = [];

// Номер последнего перехода: нужен, чтобы опоздавший ответ сервера
// не перерисовал страницу, с которой пользователь уже ушёл
let navigationId = 0;

export const getToken = () => {
  const token = user ? `Bearer ${user.token}` : undefined;
  return token;
};

export const logout = () => {
  user = null;
  removeUserFromLocalStorage();
  goToPage(POSTS_PAGE);
};

/**
 * Включает страницу приложения
 */
export const goToPage = (newPage, data) => {
  if (
    [
      POSTS_PAGE,
      AUTH_PAGE,
      ADD_POSTS_PAGE,
      USER_POSTS_PAGE,
      LOADING_PAGE,
    ].includes(newPage)
  ) {
    const currentId = ++navigationId;

    if (newPage === ADD_POSTS_PAGE) {
      /* Если пользователь не авторизован, то отправляем его на страницу авторизации перед добавлением поста */
      page = user ? ADD_POSTS_PAGE : AUTH_PAGE;
      return renderApp();
    }

    if (newPage === POSTS_PAGE || newPage === USER_POSTS_PAGE) {
      page = LOADING_PAGE;
      renderApp();

      const request =
        newPage === POSTS_PAGE
          ? getPosts({ token: getToken() })
          : getUserPosts({ token: getToken(), userId: data.userId });

      return request
        .then((newPosts) => {
          if (currentId !== navigationId) return;
          page = newPage;
          posts = newPosts;
          renderApp();
          window.scrollTo(0, 0);
        })
        .catch((error) => {
          if (currentId !== navigationId) return;
          console.error(error);
          // Токен устарел: выходим из аккаунта
          if (error.message === "Нет авторизации" && user) {
            return logout();
          }
          // Не повторяем запрос по кругу, а показываем ошибку
          page = newPage;
          posts = [];
          renderApp();
          alert("Не удалось загрузить посты. Проверьте интернет и обновите страницу.");
        });
    }

    page = newPage;
    renderApp();

    return;
  }

  throw new Error("страницы не существует");
};

const renderApp = () => {
  const appEl = document.getElementById("app");
  if (page === LOADING_PAGE) {
    return renderLoadingPageComponent({
      appEl,
      user,
      goToPage,
    });
  }

  if (page === AUTH_PAGE) {
    return renderAuthPageComponent({
      appEl,
      setUser: (newUser) => {
        user = newUser;
        saveUserToLocalStorage(user);
        goToPage(POSTS_PAGE);
      },
      user,
      goToPage,
    });
  }

  if (page === ADD_POSTS_PAGE) {
    return renderAddPostPageComponent({
      appEl,
      onAddPostClick({ description, imageUrl }) {
        return addPost({ token: getToken(), description, imageUrl }).then(() =>
          goToPage(POSTS_PAGE),
        );
      },
    });
  }

  if (page === POSTS_PAGE || page === USER_POSTS_PAGE) {
    return renderPostsPageComponent({
      appEl,
      isUserPage: page === USER_POSTS_PAGE,
    });
  }
};

goToPage(POSTS_PAGE);
