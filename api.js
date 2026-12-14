// Замени на свой, чтобы получить независимый от других набор данных.
// "боевая" версия инстапро лежит в ключе prod
const personalKey = "zelimhan-khazhmuradov";
const baseHost = "https://webdev-hw-api.vercel.app";
const postsHost = `${baseHost}/api/v1/${personalKey}/instapro`;

// Общая проверка ответа сервера для запросов, связанных с постами
function handleResponse(response) {
  if (response.status === 401) {
    throw new Error("Нет авторизации");
  }
  if (response.status === 400) {
    throw new Error("Некорректные данные");
  }
  if (!response.ok) {
    throw new Error("Ошибка сервера, попробуйте позже");
  }
  return response.json();
}

// Заголовок авторизации добавляем, только если пользователь вошёл
const authHeaders = (token) => (token ? { Authorization: token } : {});

export function getPosts({ token }) {
  return fetch(postsHost, { headers: authHeaders(token) })
    .then(handleResponse)
    .then((data) => data.posts);
}

export function getUserPosts({ token, userId }) {
  return fetch(`${postsHost}/user-posts/${userId}`, {
    headers: authHeaders(token),
  })
    .then(handleResponse)
    .then((data) => data.posts);
}

export function addPost({ token, description, imageUrl }) {
  return fetch(postsHost, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ description, imageUrl }),
  }).then(handleResponse);
}

// Ставит или снимает лайк, возвращает обновлённый пост
export function toggleLike({ token, postId, isLiked }) {
  const action = isLiked ? "dislike" : "like";
  return fetch(`${postsHost}/${postId}/${action}`, {
    method: "POST",
    headers: authHeaders(token),
  })
    .then(handleResponse)
    .then((data) => data.post);
}

export function registerUser({ login, password, name, imageUrl }) {
  return fetch(baseHost + "/api/user", {
    method: "POST",
    body: JSON.stringify({
      login,
      password,
      name,
      imageUrl,
    }),
  }).then((response) => {
    if (response.status === 400) {
      throw new Error("Такой пользователь уже существует");
    }
    return response.json();
  });
}

export function loginUser({ login, password }) {
  return fetch(baseHost + "/api/user/login", {
    method: "POST",
    body: JSON.stringify({
      login,
      password,
    }),
  }).then((response) => {
    if (response.status === 400) {
      throw new Error("Неверный логин или пароль");
    }
    return response.json();
  });
}

// Загружает картинку в облако, возвращает url загруженной картинки
export function uploadImage({ file }) {
  const data = new FormData();
  data.append("file", file);

  return fetch(baseHost + "/api/upload/image", {
    method: "POST",
    body: data,
  }).then((response) => {
    return response.json();
  });
}
