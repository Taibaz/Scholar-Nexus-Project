const Subject = require('../models/Subject')

exports.getSubjects = async (req, res) => {

  try {

    const query = {}
    if (req.query.semester) query.semester = Number(req.query.semester)

    const subjects = await Subject
      .find(query)
      .populate('faculty_id', 'full_name email fac_code')
      .sort({ semester: 1, subject_name: 1 })

    res.json(subjects)

  } catch (err) {

    console.log(err)

    res.status(500).json({
      message: 'Failed to fetch subjects'
    })
  }
}

exports.createSubject = async (req, res) => {

  try {

    const subject = new Subject(req.body)

    await subject.save()

    res.status(201).json({
      message: 'Subject created'
    })

  } catch (err) {

    console.log(err)

    res.status(500).json({
      message: 'Failed to create subject'
    })
  }
}

exports.deleteSubject = async (req, res) => {

  try {

    await Subject.findByIdAndDelete(
      req.params.id
    )

    res.json({
      message: 'Deleted successfully'
    })

  } catch (err) {

    console.log(err)

    res.status(500).json({
      message: 'Delete failed'
    })
  }
}