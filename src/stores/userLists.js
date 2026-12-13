import { map } from "nanostores";

export const userLists = map({
    listCount: {
        public: 0,
        private: 0,
    },
    quotaCount: {
        public: 0,
        private: 0,
    },
});

export const setCount = ({
    public: publicCount,
    private: privateCount,
    quotaPublic = publicCount,
    quotaPrivate = privateCount,
}) => {
    const current = userLists.get();
    userLists.set({
        ...current,
        listCount: {
            public: publicCount,
            private: privateCount,
        },
        quotaCount: {
            public: quotaPublic,
            private: quotaPrivate,
        },
    });
};

export const adjustCount = (isPrivate, delta, isWedding = false) => {
    if (isWedding) return;
    const current = userLists.get();
    const { listCount } = current;
    const updatedListCount = {
        ...listCount,
        [isPrivate ? "private" : "public"]:
            (isPrivate ? listCount.private : listCount.public) + delta,
    };

    userLists.set({
        ...current,
        listCount: updatedListCount,
        quotaCount: isWedding
            ? current.quotaCount
            : {
                  ...current.quotaCount,
                  [isPrivate ? "private" : "public"]:
                      current.quotaCount[isPrivate ? "private" : "public"] +
                      delta,
              },
    });
};

export default {
    userLists,
    setCount,
    adjustCount,
};
