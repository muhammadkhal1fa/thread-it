const pool = require("../config/db");

// the ILIKE sql keyword uses '_' & '%' symbols as placeholders for one character
// and character closure respectively. so we need to replace them in the query
// with themselves preceded by a backslash. (m3rfsh meen el re5em elly hyktb
// % fel search bas eshta msh mohem) 
const escapeLikePattern = (text) => text.replace(/[\\%_]/g, "\\$&");

// return up to 5 communities and 5 users whose names match the query.
// Names that start with the query come first, then names that only contain it.
// then we sort communities by member count, users by karma.
const suggest = async (query) => {
    const escaped = escapeLikePattern(query);
    const containsPattern = `%${escaped}%`;
    const startsWithPattern = `${escaped}%`;

    // ::int syntax typecasts the member_count as int (postgres is neat)
    const communities = await pool.query(
        `SELECT community_id, name,
           (SELECT COUNT(*)::int FROM community_members WHERE community_members.community_id = communities.community_id) AS member_count
         FROM communities
         WHERE name ILIKE $1
         ORDER BY name ILIKE $2 DESC, member_count DESC, name
         LIMIT 5`,
        [containsPattern, startsWithPattern]
    );

    const users = await pool.query(
        `SELECT user_id, username, displayname, pfp, karma
         FROM users
         WHERE username ILIKE $1 OR displayname ILIKE $1
         ORDER BY username ILIKE $2 DESC, karma DESC, username
         LIMIT 5`,
        [containsPattern, startsWithPattern]
    );

    return {
        query,
        communities: communities.rows,
        users: users.rows,
    };
};

module.exports = { suggest };
