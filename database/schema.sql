--custom enum type for post tags and community visibility
    CREATE TYPE post_tag AS ENUM ('Spoiler', 'Brand affiliate', 'NSFW');
    CREATE TYPE community_visibility AS ENUM ('public', 'private');
    CREATE TYPE community_role AS ENUM ('member', 'moderator');  --the owner is communities.creator_id
    CREATE TYPE platform_role AS ENUM ('user', 'admin');  --platform role


--users TAble
    CREATE TABLE users (
        user_id SERIAL PRIMARY KEY,  --SERIAL to auto increment the count of ids alone
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        dob TIMESTAMPTZ,   --TZ stands for Timezone, meaning that time incoming is first converted to UTC.
        username VARCHAR(50) UNIQUE NOT NULL,
        displayname VARCHAR(100) NOT NULL,
        pfp TEXT,
        karma INT NOT NULL DEFAULT 0,
        contributions INT NOT NULL DEFAULT 0,
        posts INT NOT NULL DEFAULT 0,
        comments INT NOT NULL DEFAULT 0,
        role platform_role NOT NULL DEFAULT 'user',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

--communities Table
    CREATE TABLE communities (
        community_id SERIAL PRIMARY KEY,
        creator_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT, --Prevents deleteion of that user_id till they transfter the ownserhip of the communities they hold to another user
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        category VARCHAR(50),
        visibility community_visibility NOT NULL DEFAULT 'public',
        weekly_visitors INT NOT NULL DEFAULT 0,
        weekly_contributions INT NOT NULL DEFAULT 0,
        rules TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

--posts Table
    CREATE TABLE posts (
        post_id SERIAL PRIMARY KEY,
        author_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE, --If a user deletes their account, Every post they posted gets removed aswell
        community_id INT REFERENCES communities(community_id) ON DELETE CASCADE, --same here, if a community is deleted, any post that came from it is deleted.
        title VARCHAR(300) NOT NULL,
        flair VARCHAR(100),
        tag post_tag,
        body TEXT,
        image TEXT,
        video TEXT,
        upvotes INT NOT NULL DEFAULT 0,
        downvotes INT NOT NULL DEFAULT 0,
        is_removed BOOLEAN NOT NULL DEFAULT FALSE,
        date_of_publish TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ,
    --threads and replies, yahia
        last_comment_id INT NOT NULL DEFAULT 0,  --next comment number for this post
        comment_count INT NOT NULL DEFAULT 0,
        thread_count INT NOT NULL DEFAULT 0      --number of top level comments
    );

--comments Table 
    CREATE TABLE comments (
        post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
        comment_id INT NOT NULL,              --1, 2, 3... per post
        parent_comment_id INT,                --NULL = top-level comment
        thread_id INT NOT NULL,               --the top-level comment this belongs to
        depth SMALLINT NOT NULL DEFAULT 0,    --0 = top-level, 1 = reply, 2 = reply to reply...
        author_id INT REFERENCES users(user_id) ON DELETE SET NULL,
        body TEXT NOT NULL,
        reply_count INT NOT NULL DEFAULT 0,
        is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
        is_removed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ,

        PRIMARY KEY (post_id, comment_id),
        FOREIGN KEY (post_id, parent_comment_id) REFERENCES comments(post_id, comment_id) ON DELETE CASCADE
    );

--post_votes Table 
    CREATE TABLE post_votes (
        user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
        vote_type SMALLINT NOT NULL CHECK (vote_type IN (-1, 1)),
        PRIMARY KEY (user_id, post_id)  --Composite Primary Key
    );

--comment_votes Table
    CREATE TABLE comment_votes (
        user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        post_id INT NOT NULL,
        comment_id INT NOT NULL,
        vote_type SMALLINT NOT NULL CHECK (vote_type IN (-1, 1)),
        PRIMARY KEY (user_id, post_id, comment_id),
        FOREIGN KEY (post_id, comment_id) REFERENCES comments(post_id, comment_id) ON DELETE CASCADE
    );

--community_members Table 
    CREATE TABLE community_members (
        user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        community_id INT NOT NULL REFERENCES communities(community_id) ON DELETE CASCADE,
        role community_role NOT NULL DEFAULT 'member',
        joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, community_id)--also composite Primary Key
    );

--coookiesss 
    CREATE TABLE session (
        sid VARCHAR PRIMARY KEY,  --random session ID
        sess JSON NOT NULL,  --session data
        expire TIMESTAMP NOT NULL  --when the login runs out
    );